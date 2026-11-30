package com.mawred.app.data

import com.mawred.app.data.api.Api
import com.mawred.app.data.api.ApiJson
import com.mawred.app.data.api.newIdempotencyKey
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put

@Serializable data class AdminOrder(val id: String, val number: String = "", val shopName: String = "", val status: String = "", val createdAt: Long = 0, val items: Int = 0, val total: Long = 0, val paymentMethod: String = "cash", val sla: Sla? = null)
@Serializable data class Agent(val uid: String, val displayName: String = "", val phone: String? = null, val activeTasks: Int = 0)

/** عمليات الإدارة والمندوب على Android؛ كل كتابة عبر الخادم بصلاحياته. */
class AdminRepository(private val api: Api) {
    suspend fun orders(filter: String): List<AdminOrder> = api.get(if (filter == "all") "/orders" else "/orders?filter=$filter")["orders"]!!.jsonArray.map { ApiJson.decodeFromJsonElement(AdminOrder.serializer(), it) }

    suspend fun agents(): List<Agent> = api.get("/delivery/board")["agents"]?.jsonArray?.map { ApiJson.decodeFromJsonElement(Agent.serializer(), it) }.orEmpty()

    suspend fun assignAgent(orderId: String, agentId: String) { api.post("/orders/$orderId/assign-agent", buildJsonObject { put("agentId", agentId) }) }

    suspend fun setAvailability(productId: String, available: Boolean) { api.request("PATCH", "/admin/products/$productId", buildJsonObject { put("available", available) }) }

    /** نشر مسودة (إظهارها للمحلات) بعد مراجعة سعرها. */
    suspend fun setVisible(productId: String, visible: Boolean) { api.request("PATCH", "/admin/products/$productId", buildJsonObject { put("visible", visible) }) }

    /** يرفع الصورة ومصغّرتها (WebP) ثم يضيفهما لصور المنتج الحالية كما هي على الخادم لحظة الرفع. */
    suspend fun addImage(productId: String, main: ByteArray, thumb: ByteArray, cutout: Boolean): String {
        val key = api.upload("/admin/uploads/product-image", main, "image/webp")["key"]!!.jsonPrimitive.content
        val small = api.upload("/admin/uploads/product-image", thumb, "image/webp")["key"]!!.jsonPrimitive.content
        val current = api.request("GET", "/catalog")["products"]?.jsonArray
            ?.firstOrNull { it.jsonObject["id"]?.jsonPrimitive?.content == productId }?.jsonObject?.get("images")?.jsonArray.orEmpty()
        api.request("PATCH", "/admin/products/$productId", buildJsonObject {
            put("images", buildJsonArray {
                current.forEach { add(it) }
                add(buildJsonObject { put("key", key); put("thumb", small); put("cutout", cutout) })
            })
        })
        return key
    }

    /** إجراءات المندوب: بدء الطريق، التسليم بإثبات، التعذّر بسبب. */
    suspend fun deliver(orderId: String, receiver: String, collected: Long) {
        api.post("/orders/$orderId/transition", buildJsonObject {
            put("to", "delivered")
            put("proof", buildJsonObject { put("receiverName", receiver.trim()); put("collectedAmount", collected) })
        }, newIdempotencyKey())
    }
}
