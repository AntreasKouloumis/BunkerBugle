package com.antreaskouloumis.bunkerbugle

import org.json.JSONObject
import java.time.LocalDate

/** What the page left behind for the bubble and the reminder: the censored files left on one day. On any later day a whole edition waits. */
class Brief(private val day: String, private val open: Int, private val all: Int, private val size: Int) {
    private fun sameDay(date: LocalDate) = day == date.toString()

    fun left(date: LocalDate) = if (sameDay(date)) open else size

    /** The share of the edition that is open, from 0 to 1. */
    fun done(date: LocalDate) = if (sameDay(date) && all > 0) 1f - open.toFloat() / all else 0f

    companion object {
        fun read(text: String) = JSONObject(text).run { Brief(getString("day"), getInt("left"), getInt("all"), getInt("size")) }
    }
}
