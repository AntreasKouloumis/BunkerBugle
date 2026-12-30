package com.antreaskouloumis.bunkerbugle

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Handler
import android.os.Looper
import java.time.LocalDateTime
import java.time.ZoneId

/** What the user switched on, and the last brief from the page. */
object Store {
    private fun prefs(c: Context) = c.getSharedPreferences("shell", Context.MODE_PRIVATE)
    fun brief(c: Context): Brief? = prefs(c).getString("brief", null)?.let { runCatching { Brief.read(it) }.getOrNull() }
    fun setBrief(c: Context, brief: String) = prefs(c).edit().putString("brief", brief).apply()
    fun has(c: Context, key: String, default: Boolean = false) = prefs(c).getBoolean(key, default)
    fun set(c: Context, key: String, on: Boolean) = prefs(c).edit().putBoolean(key, on).apply()

    fun time(c: Context, key: String) = prefs(c).getLong(key, 0)
    fun setTime(c: Context, key: String, at: Long) = prefs(c).edit().putLong(key, at).apply()

    /** How many of the app's own screens are in view. The bubble and the reminders stay away meanwhile. */
    var screens = 0
}

/** The reminder: once in the evening, while files of today's edition are still censored. */
object Nags {
    const val BUBBLE_ID = 1
    private const val NAG_ID = 2
    private const val HOUR = 19
    private const val NAGS = "nags"
    private const val BUBBLE = "bubble"

    fun next(now: LocalDateTime): LocalDateTime = now.toLocalDate().atTime(HOUR, 0).let { if (it > now) it else it.plusDays(1) }

    /** Sets the alarm for the next reminder, replacing the one before. */
    fun schedule(c: Context) {
        val alarms = c.getSystemService(AlarmManager::class.java)
        val intent = PendingIntent.getBroadcast(c, 0, Intent(c, NagReceiver::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        if (!Store.has(c, "nags", true)) return alarms.cancel(intent)
        val at = next(LocalDateTime.now()).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
        // One that is due but not told yet keeps its time, so it is not lost to a change in the same minute
        if (Store.time(c, "nagAt").let { it == 0L || it > System.currentTimeMillis() || it == Store.time(c, "nagTold") }) Store.setTime(c, "nagAt", at)
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent)
    }

    /** Android may deliver an alarm late. While the bubble is on, it looks every minute the screen is on. */
    fun catchUp(c: Context) {
        val at = Store.time(c, "nagAt")
        if (at == 0L || System.currentTimeMillis() < at || !Store.has(c, "nags", true)) return
        Store.setTime(c, "nagTold", at)
        schedule(c)
        nag(c, LocalDateTime.now())
    }

    fun clear(c: Context) = c.getSystemService(NotificationManager::class.java).cancel(NAG_ID)

    /** Title and text, or null when there is nothing to say. An alarm that comes after midnight is no news. */
    fun words(brief: Brief, now: LocalDateTime): Pair<String, String>? {
        val left = brief.left(now.toLocalDate())
        if (left == 0 || now.hour < HOUR) return null
        return "Today's edition closes at midnight." to if (left == 1) "1 file is still censored." else "$left files are still censored."
    }

    private fun nag(c: Context, now: LocalDateTime) {
        // On screen, the page shows it
        if (Store.screens > 0) return
        val (title, text) = Store.brief(c)?.let { words(it, now) } ?: return
        val open = PendingIntent.getActivity(c, 0, Intent(c, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        val notice = base(c, NAGS).setContentTitle(title).setContentText(text)
            .setStyle(Notification.BigTextStyle().bigText(text)).setContentIntent(open).setAutoCancel(true).build()
        // Without the permission Android drops it
        c.getSystemService(NotificationManager::class.java).notify(NAG_ID, notice)
    }

    /** The quiet notification Android requires while the bubble is on. */
    fun bubble(c: Context): Notification {
        val off = PendingIntent.getService(c, 0, Intent(c, BubbleService::class.java).setAction(BubbleService.OFF), PendingIntent.FLAG_IMMUTABLE)
        val open = PendingIntent.getActivity(c, 1, PanelActivity.intent(c), PendingIntent.FLAG_IMMUTABLE)
        return base(c, BUBBLE).setContentTitle(c.getString(R.string.bubble_on)).setContentIntent(open)
            .addAction(Notification.Action.Builder(null, c.getString(R.string.turn_off), off).build()).setOngoing(true).build()
    }

    private fun base(c: Context, channel: String): Notification.Builder {
        c.getSystemService(NotificationManager::class.java).createNotificationChannels(
            listOf(
                NotificationChannel(NAGS, c.getString(R.string.channel_nags), NotificationManager.IMPORTANCE_HIGH),
                NotificationChannel(BUBBLE, c.getString(R.string.channel_bubble), NotificationManager.IMPORTANCE_MIN),
            )
        )
        return Notification.Builder(c, channel).setSmallIcon(R.drawable.ic_notice).setColor(c.getColor(R.color.fire))
    }
}

class NagReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (Link.get(context) == "") return Nags.catchUp(context)
        // The PC may know better: a moment to fetch what was done there
        val pending = goAsync()
        val main = Handler(Looper.getMainLooper())
        val until = System.currentTimeMillis() + 7000
        Link.hold(context, this)
        main.post(object : Runnable {
            override fun run() {
                if (!Link.on && System.currentTimeMillis() < until) { main.postDelayed(this, 200); return }
                Nags.catchUp(context)
                Link.release(this@NagReceiver)
                pending.finish()
            }
        })
    }
}

/** Alarms are lost in a restart or an update, and wrong after a change of the clock. */
class RestartReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        Nags.schedule(context)
        if (intent.action == Intent.ACTION_BOOT_COMPLETED || intent.action == Intent.ACTION_MY_PACKAGE_REPLACED) BubbleService.start(context)
    }
}
