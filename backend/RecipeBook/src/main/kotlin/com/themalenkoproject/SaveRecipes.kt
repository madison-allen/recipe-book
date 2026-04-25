package com.themalenkoproject

import com.themalenkoproject.utils.RECIPE_DB_TABLE
import org.http4k.client.JavaHttpClient
import org.http4k.core.HttpHandler
import org.http4k.core.Method.GET
import org.http4k.core.Request
import org.http4k.core.Response
import org.http4k.core.Status
import org.http4k.core.Status.Companion.BAD_REQUEST
import org.http4k.core.Status.Companion.INTERNAL_SERVER_ERROR
import java.net.URLDecoder
import java.sql.Connection
import java.sql.DriverManager
import java.sql.SQLException
import java.sql.Statement


/*
    Many recipe sites usually have a print button.
    Sometimes this button has anchor tag with an actual link.
    Many times the button just adds a "?print=" to the end of the url
 */
fun saveNewRecipe(request: Request): Response {
    var url: String = request.query("url") ?: return Response(BAD_REQUEST).body("No URL specified.")
    var recipeName: String = request.query("recipe_name") ?: return Response(BAD_REQUEST).body("No recipe name specified.")
    val client: HttpHandler = JavaHttpClient()

    // decode params to be stored and allow a request to be made
    url = URLDecoder.decode(url, "UTF-8")
    recipeName = URLDecoder.decode(recipeName, "UTF-8")

    val response: Response = client.invoke(Request(GET, url))

    // Search page for a link to a print version of the recipe
    val html: String =  response.bodyString()
    val regex = Regex("href=https\"[^\"]*print[^\"]*\"")
    val match: String? = regex.find(html)?.value

    // Fallback if a link to print version couldn't be found
    if (match == null) url += "?print=" else url = match

    val status: Status = insertRecipe(recipeName, url);

    return Response(status)
}

fun handleDatabaseConnection(): Connection {
    val url = "jdbc:sqlite:recipe.db"
    val connection = DriverManager.getConnection(url)
    val statement: Statement = connection.createStatement()

    try {
        statement.execute(
            """
            CREATE TABLE IF NOT EXISTS $RECIPE_DB_TABLE (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                url TEXT NOT NULL,
                last_made DATE,
                planned DATE
            );
        """.trimIndent()
        )
    } catch (e: Exception) {
        e.printStackTrace()
    }

    return connection
}

fun insertRecipe(recipeName: String, url: String): Status {
    val connection = handleDatabaseConnection()
    val statement: Statement = connection.createStatement()

    try {
        val query = "INSERT INTO $RECIPE_DB_TABLE (title, url) VALUES(?, ?);"
        val preparedStatement = connection.prepareStatement(query)

        preparedStatement.setString(1, recipeName)
        preparedStatement.setString(2, url)

        preparedStatement.execute()
    }catch (e: Exception) {
        e.printStackTrace()
        return INTERNAL_SERVER_ERROR
    }

    return Status.OK
}