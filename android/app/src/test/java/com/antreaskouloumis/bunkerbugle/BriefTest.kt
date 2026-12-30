package com.antreaskouloumis.bunkerbugle

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.time.LocalDateTime

class BriefTest {
    private fun at(hour: Int, minute: Int = 0): LocalDateTime = LocalDateTime.of(2026, 12, 25, hour, minute)
    private fun brief(left: Int) = Brief.read("""{"day":"2026-12-25","left":$left,"all":8,"size":6}""")

    @Test fun aNewDayHasAWholeEdition() {
        val today = at(9).toLocalDate()
        assertEquals(2, brief(2).left(today))
        assertEquals(0.75f, brief(2).done(today))
        assertEquals(6, brief(2).left(today.plusDays(1)))
        assertEquals(0f, brief(0).done(today.plusDays(1)))
    }

    @Test fun remindsOnceInTheEvening() {
        assertEquals(at(19), Nags.next(at(18, 59)))
        assertEquals(at(19).plusDays(1), Nags.next(at(19)))
        assertEquals("2 files are still censored.", Nags.words(brief(2), at(19))?.second)
        assertEquals("1 file is still censored.", Nags.words(brief(1), at(21))?.second)
        assertNull(Nags.words(brief(0), at(19)))
        assertNull("after midnight", Nags.words(brief(2), at(0, 5).plusDays(1)))
    }
}
