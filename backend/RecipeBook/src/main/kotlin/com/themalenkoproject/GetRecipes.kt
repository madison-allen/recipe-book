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
    val connection = handleDatabaseConnection()
    val statement: Statement = connection.createStatement()

    var status: Status = Status.OK
    val recipes = mutableListOf<RecipeEntry>()
    var body = ""

    try {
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
        body = Json.encodeToString(recipes)
    } catch (e: Exception) {
        e.printStackTrace()
        return Response(INTERNAL_SERVER_ERROR).body(e.message.toString())
    }

    return Response(status).body(body)
}