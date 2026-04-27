package com.themalenkoproject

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

val Cors = ServerFilters.Cors(
    CorsPolicy(
        originPolicy = OriginPolicy.AllowAll(),
        methods = listOf(GET, POST, PUT, OPTIONS),
        headers = listOf("Content-Type"),
        credentials = false
    )
);

val publicRoutes = "/login" bind GET to ::login;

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
        publicRoutes,
        jwtRoutes
    )
);

fun main() {
    println("START")

    // I don't have any plans currently of allowing the creation of more than one user
    val username = System.getenv("USERNAME") ?: throw IllegalStateException("USERNAME is not set")
    val password = System.getenv("PASSWORD") ?: throw IllegalStateException("PASSWORD is not set")
    createUser(username, password);

    val printingApp: HttpHandler = PrintRequest().then(app)
    val server = printingApp.asServer(SunHttp(9000)).start()

    println("Server started on " + server.port())
}