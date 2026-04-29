package com.themalenkoproject

import com.themalenkoproject.utils.LoginRequest
import com.themalenkoproject.utils.USERS_DB_TABLE
import org.http4k.core.Body
import org.http4k.core.Request
import org.http4k.core.Response
import org.http4k.core.Status.Companion.UNAUTHORIZED
import org.http4k.core.Status.Companion.OK
import org.mindrot.jbcrypt.BCrypt
import org.http4k.format.Jackson.auto
import java.sql.ResultSet
import com.auth0.jwt.JWT
import com.auth0.jwt.algorithms.Algorithm
import com.themalenkoproject.utils.ISSUER
import org.http4k.core.Filter
import java.util.Date

val JWT_SECRET = System.getenv("JWT_SECRET") ?: throw IllegalStateException("JWT_SECRET is not set");

fun login(request: Request): Response {
    val loginLens = Body.auto<LoginRequest>().toLens();
    val login = loginLens(request);
    val username = login.username;
    val password = login.password;

    val query = "SELECT password FROM $USERS_DB_TABLE WHERE username = ?";
    handleDatabaseConnection().use { connection ->
        val preparedStatement = connection.prepareStatement(query)

        preparedStatement.setString(1, username);

        val result: ResultSet = preparedStatement.executeQuery();
        if (!result.next()) {
            return Response(UNAUTHORIZED);
        }

        val hashed = result.getString("password")
        if (!verifyPassword(password, hashed)) {
            return Response(UNAUTHORIZED);
        }

        val token = createToken(username);
        return Response(OK)
            .header("Content-Type", "application/json")
            .body("""{"token":"$token"}""");
    }
}

fun createUser(username: String, password: String) {
    try {
        handleDatabaseConnection().use { connection ->
            val statement = connection.createStatement();
            statement.execute(
                """
            CREATE TABLE IF NOT EXISTS $USERS_DB_TABLE (
                username TEXT PRIMARY KEY,
                password TEXT NOT NULL
            );
            """.trimIndent()
            );

            val query = "INSERT INTO $USERS_DB_TABLE (username, password) VALUES(?, ?);"
            val preparedStatement = connection.prepareStatement(query)
            val hashed = hashPassword(password);

            preparedStatement.setString(1, username);
            preparedStatement.setString(2, hashed);

            preparedStatement.execute();
        }
    } catch (e: Exception) {
        println("Cannot create user. Most likely it already exists");
    }
}

fun hashPassword(password: String): String {
    return BCrypt.hashpw(password, BCrypt.gensalt())
}

fun verifyPassword(password: String, hashed: String): Boolean {
    return BCrypt.checkpw(password, hashed)
}

fun createToken(username: String): String {
    val algorithm = Algorithm.HMAC256(JWT_SECRET);

    return JWT.create()
        .withSubject(username)
        .withIssuer(ISSUER)
        .withExpiresAt(Date(System.currentTimeMillis() + 7 * 24 * 60 * 60 * 1000)) // 7 days. Temporary as I don't feel like dealing with refreshes right now
        .sign(algorithm)
}

fun verifyToken(token: String): String? {
    return try {
        val algorithm = Algorithm.HMAC256(JWT_SECRET);

        val verifier = JWT.require(algorithm)
            .withIssuer(ISSUER)
            .build()

        val decoded = verifier.verify(token)
        decoded.subject
    } catch (e: Exception) {
        null
    }
}

val authFilter = Filter { next ->
    { req ->
        val token = req.header("Authorization")?.removePrefix("Bearer ")

        val user = token?.let { verifyToken(it) }

        if (user == null) {
            Response(UNAUTHORIZED)
        } else {
            next(req)
        }
    }
}