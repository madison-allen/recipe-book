package com.themalenkoproject

import com.themalenkoproject.utils.DB_URL
import com.themalenkoproject.utils.RECIPE_DB_TABLE
import org.http4k.core.HttpHandler
import org.http4k.core.Method.OPTIONS
import org.http4k.core.Method.GET
import org.http4k.core.Method.POST
import org.http4k.core.Method.PUT
import org.http4k.core.then
import org.http4k.filter.AllowAll
import org.http4k.filter.CorsPolicy
import org.http4k.filter.DebuggingFilters.PrintRequest
import org.http4k.filter.OriginPolicy
import org.http4k.filter.ServerFilters
import org.http4k.routing.bind
import org.http4k.routing.routes
import org.http4k.server.SunHttp
import org.http4k.server.asServer
import java.sql.Connection
import java.sql.DriverManager
import kotlin.use

val Cors = ServerFilters.Cors(
    CorsPolicy(
        originPolicy = OriginPolicy.AllowAll(),
        methods = listOf(GET, POST, PUT, OPTIONS),
        headers = listOf("Content-Type", "Authorization"),
        credentials = false
    )
);

val publicRoutes = "/login" bind POST to ::login;

val jwtRoutes = authFilter.then(
    routes(
        "/saveNewRecipe" bind POST to ::saveNewRecipe,
        "/getAllRecipes" bind GET to ::getAllRecipes,
        "/updateLastMade" bind PUT to ::updateLastMade,
        "/updatePlanned" bind PUT to ::updatePlanned,
        "/updateUrl" bind PUT to ::updateUrl,
        "/updateTitle" bind PUT to ::updateTitle
    )
);

val app: HttpHandler = Cors.then(
    routes(
        "/api" bind publicRoutes,
        "/api" bind jwtRoutes
    )
);

fun main() {
    println("START")

    // I don't have any plans currently of allowing the creation of more than one user
    val username = System.getenv("USERNAME") ?: throw IllegalStateException("USERNAME is not set")
    val password = System.getenv("PASSWORD") ?: throw IllegalStateException("PASSWORD is not set")
    createUser(username, password);

    initDatabaseConnection();

    val printingApp: HttpHandler = PrintRequest().then(app)
    val server = printingApp.asServer(SunHttp(9000)).start()

    println("Server started on " + server.port())
}

fun initDatabaseConnection() {
    DriverManager.getConnection(DB_URL).use { connection ->
        connection.createStatement().use { statement ->
            statement.execute("""
                CREATE TABLE IF NOT EXISTS $RECIPE_DB_TABLE (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    url TEXT NOT NULL,
                    last_made DATE,
                    planned DATE
                );
            """.trimIndent());
        };
    };
}