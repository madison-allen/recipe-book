package com.themalenkoproject

import org.http4k.core.HttpHandler
import org.http4k.core.Method.OPTIONS
import org.http4k.core.Method.GET
import org.http4k.core.Method.POST
import org.http4k.core.Method.PUT
import org.http4k.core.then
import org.http4k.filter.AnyOf
import org.http4k.filter.CorsPolicy
import org.http4k.filter.DebuggingFilters.PrintRequest
import org.http4k.filter.OriginPolicy
import org.http4k.filter.ServerFilters
import org.http4k.routing.bind
import org.http4k.routing.routes
import org.http4k.server.SunHttp
import org.http4k.server.asServer

val app: HttpHandler = ServerFilters.Cors(
    CorsPolicy(
        originPolicy = OriginPolicy.AnyOf(listOf("http://localhost:3000")),
        methods = listOf(GET, POST, PUT, OPTIONS),
        headers = listOf("Content-Type"),
        credentials = true
    )).then(
    routes(
    "/saveNewRecipe" bind POST to ::saveNewRecipe,
    "/getAllRecipes" bind GET to ::getAllRecipes,
    "/updateLastMade" bind PUT to ::updateLastMade,
    "/updatePlanned" bind PUT to ::updatePlanned,
    "/updateUrl" bind PUT to ::updateUrl,
    "/updateTitle" bind PUT to ::updateTitle
))

fun main() {
    println("START")
    val printingApp: HttpHandler = PrintRequest().then(app)

    val server = printingApp.asServer(SunHttp(9000)).start()

    println("Server started on " + server.port())
}