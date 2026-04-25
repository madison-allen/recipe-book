package com.themalenkoproject

import org.http4k.core.Method.GET
import org.http4k.core.Request
import org.http4k.core.Response
import org.http4k.core.Status.Companion.OK
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test

class RecipeBookTest {

    @Test
    fun `Ping test`() {
        assertEquals(true, true)
    }

}
