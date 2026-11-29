package org.okayu.showdown

import android.hardware.input.InputManager
import android.os.Handler
import android.os.Looper
import android.view.InputDevice
import android.view.KeyEvent
import android.view.MotionEvent

internal class GamepadInput(
 private val manager: InputManager,
 private val emit: (String, String) -> Unit,
) : InputManager.InputDeviceListener {
 private val handler = Handler(Looper.getMainLooper())
 private val held = mutableMapOf<String, Set<String>>()
 private var activeDevice = -1
 private var family = "generic"
 private val directions = setOf("left", "right", "up", "down")
 private var direction: String? = null
 private var directionFromPad = false
 private var threshold = .60f
 private var swap = false
 fun configure(stickThreshold: Float, swapButtons: Boolean) {
  threshold = if (stickThreshold.isFinite()) stickThreshold.coerceIn(.40f, .80f) else .60f
  swap = swapButtons
  release()
 }
 private var listening = false

 private val repeats = object : Runnable {
  override fun run() {
   val action = direction ?: return
   if (!listening) return
   emitDirection(action)
   handler.postDelayed(this, 125)
  }
 }

 private fun emitDirection(action: String) {
  emit(family, if (directionFromPad) "dpad-" + action else action)
 }

 fun start() {
  if (listening) return
  listening = true
  manager.registerInputDeviceListener(this, handler)
 }

 fun stop() {
  if (listening) manager.unregisterInputDeviceListener(this)
  listening = false
  reset()
 }

 fun release() {
  held.clear()
  direction = null
  handler.removeCallbacks(repeats)
 }

 fun reset() {
  release()
  activeDevice = -1
  emit("generic", "reset")
 }

 override fun onInputDeviceAdded(deviceId: Int) = Unit
 override fun onInputDeviceChanged(deviceId: Int) {
  if (activeDevice == deviceId) reset()
 }
 override fun onInputDeviceRemoved(deviceId: Int) {
  if (activeDevice == deviceId) reset()
 }

 fun isController(device: InputDevice?): Boolean = device?.supportsSource(InputDevice.SOURCE_GAMEPAD) == true ||
  device?.supportsSource(InputDevice.SOURCE_JOYSTICK) == true

 private fun familyFor(device: InputDevice): String {
  val name = device.name.lowercase()
  return when {
   device.vendorId == 0x057e || "nintendo" in name || "joy-con" in name -> "switch"
   device.vendorId == 0x054c || "dualsense" in name || "dualshock" in name || "playstation" in name -> "playstation"
   device.vendorId == 0x045e || "xbox" in name || "xinput" in name -> "xbox"
   else -> "generic"
  }
 }

 fun isBackKey(event: KeyEvent): Boolean {
  val device = event.device ?: return false
  return event.keyCode == if ((familyFor(device) == "switch") xor swap) KeyEvent.KEYCODE_BUTTON_A else KeyEvent.KEYCODE_BUTTON_B
 }

 fun key(event: KeyEvent): Boolean {
  val device = event.device ?: return false
  if (!listening || !isController(device)) return false
  val layout = familyFor(device)
  val eastConfirms = (layout == "switch") xor swap
  val action = when (event.keyCode) {
   KeyEvent.KEYCODE_DPAD_LEFT -> "left"
   KeyEvent.KEYCODE_DPAD_RIGHT -> "right"
   KeyEvent.KEYCODE_DPAD_UP -> "up"
   KeyEvent.KEYCODE_DPAD_DOWN -> "down"
   KeyEvent.KEYCODE_BUTTON_A -> if (eastConfirms) "back" else "confirm"
   KeyEvent.KEYCODE_BUTTON_B -> if (eastConfirms) "confirm" else "back"
   KeyEvent.KEYCODE_BUTTON_X -> if (layout == "switch") "validate" else "inspectMove"
   KeyEvent.KEYCODE_BUTTON_Y -> if (layout == "switch") "inspectMove" else "validate"
   KeyEvent.KEYCODE_BUTTON_THUMBL -> "inspectAlly"
   KeyEvent.KEYCODE_BUTTON_THUMBR -> "inspectOpponent"
   KeyEvent.KEYCODE_BUTTON_SELECT -> "moemon"
   KeyEvent.KEYCODE_BUTTON_L1 -> "previousSection"
   KeyEvent.KEYCODE_BUTTON_R1 -> "nextSection"
   KeyEvent.KEYCODE_BUTTON_L2 -> "previousPokemon"
   KeyEvent.KEYCODE_BUTTON_R2 -> "nextPokemon"
   else -> return false
  }
  when (event.action) {
   KeyEvent.ACTION_DOWN -> if (event.repeatCount == 0) update(device, "key-${event.keyCode}", setOf(action))
   KeyEvent.ACTION_UP -> update(device, "key-${event.keyCode}", emptySet())
  }
  return true
 }

 fun motion(event: MotionEvent): Boolean {
  val device = event.device ?: return false
  if (!listening || !isController(device) || !event.isFromSource(InputDevice.SOURCE_JOYSTICK) ||
   event.actionMasked != MotionEvent.ACTION_MOVE) return false
  val old = if (activeDevice == device.id) held["axes"].orEmpty() else emptySet()
  fun axis(code: Int, action: String, sign: Int = 1): Boolean {
   val limit = if (action !in directions) .60f else threshold
   val edge = if (action in old) limit * .57f else limit
   return sign * event.getAxisValue(code) >= edge
  }
  val x = event.getAxisValue(MotionEvent.AXIS_HAT_X)
  val y = event.getAxisValue(MotionEvent.AXIS_HAT_Y)
  val hat = when {
   x < -.5f -> setOf("left")
   x > .5f -> setOf("right")
   y < -.5f -> setOf("up")
   y > .5f -> setOf("down")
   else -> emptySet()
  }
  update(device, "hat", hat)
  val actions = buildSet {
   when {
    hat.isNotEmpty() -> Unit
    axis(MotionEvent.AXIS_X, "left", -1) -> add("left")
    axis(MotionEvent.AXIS_X, "right") -> add("right")
    axis(MotionEvent.AXIS_Y, "up", -1) -> add("up")
    axis(MotionEvent.AXIS_Y, "down") -> add("down")
   }
   if (axis(MotionEvent.AXIS_LTRIGGER, "previousPokemon") || axis(MotionEvent.AXIS_BRAKE, "previousPokemon")) add("previousPokemon")
   if (axis(MotionEvent.AXIS_RTRIGGER, "nextPokemon") || axis(MotionEvent.AXIS_GAS, "nextPokemon")) add("nextPokemon")
  }
  update(device, "axes", actions)
  return true
 }

 private fun update(device: InputDevice, source: String, actions: Set<String>) {
  if (device.id != activeDevice) {
   if (actions.isEmpty()) return
   reset()
   activeDevice = device.id
   family = familyFor(device)
  }
  if (held[source].orEmpty() == actions) return
  val before = held.values.flatten().toSet()
  if (actions.isEmpty()) held.remove(source) else held[source] = actions
  val after = held.values.flatten().toSet()
  val next = after.firstOrNull { it in directions }
  directionFromPad = next != null && held.any { (key, values) -> key != "axes" && next in values }
  if (next != direction) {
   direction = next
   handler.removeCallbacks(repeats)
   if (next != null) {
    emitDirection(next)
    handler.postDelayed(repeats, 335)
   }
  }
  for (action in after - before) {
   if (action !in directions) emit(family, action)
  }
 }
}
