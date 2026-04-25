package com.themalenkoproject

import com.themalenkoproject.utils.RECIPE_DB_TABLE
import org.http4k.core.Request
import org.http4k.core.Response
import org.http4k.core.Status
import org.http4k.core.Status.Companion.BAD_REQUEST
import org.http4k.core.Status.Companion.INTERNAL_SERVER_ERROR
import java.sql.Connection

fun updateLastMade(request: Request): Response {
    val lastMade: String = request.query("last_made") ?: return Response(BAD_REQUEST).body("No last made date specified.")
    val id: Int = request.query("id")?.toInt() ?: return Response(BAD_REQUEST).body("No/Invalid ID specified.")

    return updateField("last_made", lastMade, id)
}

fun updatePlanned(request: Request): Response {
    val planned: String = request.query("planned") ?: return Response(BAD_REQUEST).body("No planned date specified.")
    val id: Int = request.query("id")?.toInt() ?: return Response(BAD_REQUEST).body("No/Invalid ID specified.")

    return updateField("planned", planned, id)
}

fun updateUrl(request: Request): Response {
    val url: String = request.query("url") ?: return Response(BAD_REQUEST).body("No url specified.")
    val id: Int = request.query("id")?.toInt() ?: return Response(BAD_REQUEST).body("No/Invalid ID specified.")

    return updateField("url", url, id)
}

fun updateTitle(request: Request): Response {
    val title: String = request.query("title") ?: return Response(BAD_REQUEST).body("No title specified.")
    val id: Int = request.query("id")?.toInt() ?: return Response(BAD_REQUEST).body("No/Invalid ID specified.")

    return updateField("title", title, id)
}

fun updateField(field: String, value: String, id: Int): Response {
    val connection: Connection = handleDatabaseConnection()

    try {
        val query = "UPDATE $RECIPE_DB_TABLE SET $field = ? WHERE id = ?;"
        val preparedStatement = connection.prepareStatement(query)

        preparedStatement.setString(1, value)
        preparedStatement.setInt(2, id)

        preparedStatement.execute()
    } catch (e: Exception) {
        e.printStackTrace()
        return Response(INTERNAL_SERVER_ERROR).body(e.message.toString())
    }

    return Response(Status.OK)
}