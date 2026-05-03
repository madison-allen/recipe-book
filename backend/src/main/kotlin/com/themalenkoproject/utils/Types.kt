package com.themalenkoproject.utils

import kotlinx.serialization.Serializable

@Serializable
data class RecipeEntry(val id: Int, val title: String, val url: String, val lastMade: String?, val planned: String?)

data class LoginRequest(val username: String, val password: String)