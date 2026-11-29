package org.okayu.showdown

import android.content.res.AssetManager
import android.webkit.WebResourceResponse
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/** Local cache for the resources addressed by the installed Showdown+ catalog. */
internal class SpriteCache(assets: AssetManager, private val directory: File) {
 private val redirects by lazy { read(assets, "redirects.json") }
 private val actions by lazy { read(assets, "offline-sprites.json") }
 private val allowed by lazy {
  actions.keys().asSequence().flatMap { actionUrls(it).asSequence() }.toHashSet()
 }
 private val lock = Any()
 private val signature = byteArrayOf(0x89.toByte(), 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)

 private fun read(assets: AssetManager, file: String) = runCatching {
  JSONObject(assets.open("client/plus/$file").bufferedReader().use { it.readText() })
 }.getOrElse { JSONObject() }

 private fun actionUrls(path: String): List<String> {
  val collection = actions.optJSONArray(path) ?: return emptyList()
  return (0 until collection.length()).map { collection.getString(it) }
 }

 private fun fileName(url: String): String {
  val digest = MessageDigest.getInstance("SHA-256").digest(url.toByteArray())
  val digits = "0123456789abcdef"
  return buildString(digest.size * 2 + 4) {
   for (byte in digest) {
    val value = byte.toInt() and 0xff
    append(digits[value ushr 4])
    append(digits[value and 0x0f])
   }
   append(".png")
  }
 }

 private fun cachedFile(url: String) = File(directory, fileName(url))

 private fun open(file: File): WebResourceResponse? = synchronized(lock) {
  if (!file.isFile) return@synchronized null
  runCatching {
   file.setLastModified(System.currentTimeMillis())
   WebResourceResponse("image/png", null, file.inputStream()).apply {
    responseHeaders = mapOf("Access-Control-Allow-Origin" to "https://appassets.androidplatform.net")
   }
  }.getOrNull()
 }

 fun response(host: String?, path: String?, url: String, canDownload: () -> Boolean): WebResourceResponse? {
  val source = when {
   host == "play.pokemonshowdown.com" || host == "pokemonshowdown.com" ->
    path?.let(redirects::optString)?.takeIf(String::isNotBlank)
   host == "raw.githubusercontent.com" && url in allowed -> url
   else -> null
  } ?: return null
  val file = cachedFile(source)
  return open(file) ?: if (!canDownload() || !download(source)) null else open(file)
 }

 fun index(): JSONObject {
  val files = directory.list()?.toHashSet().orEmpty()
  if (files.isEmpty()) return JSONObject().put("idle", JSONArray()).put("actions", JSONArray())
  val idle = redirects.keys().asSequence().filter { fileName(redirects.getString(it)) in files }.toList()
  val cached = allowed.filter { fileName(it) in files }
  return JSONObject().put("idle", JSONArray(idle)).put("actions", JSONArray(cached))
 }

 fun save(paths: JSONArray): JSONObject {
  val picked = (0 until minOf(paths.length(), 80)).map { paths.optString(it) }.distinct()
  val urls = picked.flatMap { path ->
   val idle = redirects.optString(path)
   if (idle.isBlank()) emptyList() else listOf(idle) + actionUrls(path)
  }.distinct()
  var available = 0
  for (url in urls) {
   if (cachedFile(url).isFile || download(url)) available++
  }
  return JSONObject().put("available", available).put("requested", urls.size)
 }

 private fun download(url: String): Boolean {
  if (!url.startsWith("https://raw.githubusercontent.com/JxstMichie/PokemonHD_Gen")) return false
  return runCatching {
   val destination = cachedFile(url)
   if (destination.isFile) return true
   val connection = URL(url).openConnection() as HttpURLConnection
   connection.instanceFollowRedirects = false
   connection.connectTimeout = 2500
   connection.readTimeout = 2500
   val bytes = try {
    check(connection.responseCode == 200)
    connection.inputStream.use { stream ->
     val output = java.io.ByteArrayOutputStream()
     val buffer = ByteArray(8192)
     while (true) {
      val count = stream.read(buffer)
      if (count == -1) break
      output.write(buffer, 0, count)
      check(output.size() <= 4 * 1024 * 1024)
     }
     output.toByteArray()
    }
   } finally {
    connection.disconnect()
   }
   check(bytes.size > 8 && bytes.copyOf(8).contentEquals(signature))
   synchronized(lock) {
    directory.mkdirs()
    val temporary = File.createTempFile("sprite-", ".tmp", directory)
    try {
     temporary.writeBytes(bytes)
     check(temporary.renameTo(destination))
    } finally {
     temporary.delete()
    }
    trim()
   }
   true
  }.getOrDefault(false)
 }

 private fun trim() {
  val files = directory.listFiles { file -> file.extension == "png" } ?: return
  var used = files.sumOf { it.length() }
  for (file in files.sortedBy { it.lastModified() }) {
   if (used <= 128L * 1024 * 1024) break
   val bytes = file.length()
   if (file.delete()) used -= bytes
  }
 }
}
