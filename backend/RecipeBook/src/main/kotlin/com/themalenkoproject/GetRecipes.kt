package com.themalenkoproject

import com.themalenkoproject.utils.RECIPE_DB_TABLE
import com.themalenkoproject.utils.RecipeEntry
import kotlinx.serialization.ExperimentalSerializationApi
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import org.http4k.core.Request
import org.http4k.core.Response
import org.http4k.core.Status
import org.http4k.core.Status.Companion.INTERNAL_SERVER_ERROR
import java.sql.ResultSet
import java.sql.Statement

@OptIn(ExperimentalSerializationApi::class)
fun  getAllRecipes(request: Request): Response {
    return try {
        handleDatabaseConnection().use { connection ->
            val recipes = mutableListOf<RecipeEntry>()
            val statement: Statement = connection.createStatement()
            val result: ResultSet = statement.executeQuery("""SELECT * FROM $RECIPE_DB_TABLE ORDER BY last_made DESC NULLS LAST""")
            while (result.next()) {
                val entry = RecipeEntry(
                    id = result.getInt("id"),
                    title = result.getString("title"),
                    url = result.getString("url"),
                    lastMade = result.getString("last_made"),
                    planned = result.getString("planned")
                )
                recipes.add(entry)
            }
            val body = Json.encodeToString(recipes)
            Response(Status.OK).body(body)
        }
    } catch (e: Exception) {
        e.printStackTrace()
        Response(INTERNAL_SERVER_ERROR).body(e.message.toString())
    }
}