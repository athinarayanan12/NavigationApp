package com.roadlens.app

import com.google.ai.client.generativeai.GenerativeModel
import com.google.ai.client.generativeai.type.content
import com.google.ai.client.generativeai.type.generationConfig
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

@Serializable
data class Landmark(
    val name: String,
    val description: String,
    val distance: String,
    val category: String,
    val fact: String
)

class GeminiLandmarkService(apiKey: String) {
    private val model = GenerativeModel(
        modelName = "gemini-3-flash-preview",
        apiKey = apiKey,
        generationConfig = generationConfig {
            responseMimeType = "application/json"
        }
    )

    private val json = Json { ignoreUnknownKeys = true }

    suspend fun getNearbyLandmarks(lat: Double, lng: Double): List<Landmark> {
        val prompt = """
            I am driving near coordinates ($lat, $lng). 
            Identify 1-3 famous things, landmarks, or historical sites within a 5km radius of this point.
            Provide details in a structured JSON format following this schema:
            [{"name": "...", "description": "...", "distance": "...", "category": "...", "fact": "..."}]
        """.trimIndent()

        return try {
            val response = model.generateContent(prompt)
            val jsonString = response.text ?: "[]"
            json.decodeFromString<List<Landmark>>(jsonString)
        } catch (e: Exception) {
            emptyList()
        }
    }
}
