// The Vellum helper: tells the extension how many keys were pressed on this Mac, and where the mouse is.
// Chrome starts it when the extension asks, and it ends when Chrome closes the connection.
//
// It can't tell WHICH keys. It reads the Mac's own running count of key presses, which needs no permission.
// It saves nothing and never uses the internet: it only writes to the pipe Chrome gave it.
//
// In:  {"keys": true, "mouse": true}   what the extension wants to hear about
// Out: {"version": 1}                  the answer to every request
//      {"n": 2}                        keys pressed since the last message
//      {"x": 1210.5, "y": -300}        the mouse, in points from the top left of the main screen, as Chrome counts
import CoreGraphics
import Foundation

let version = 1
let work = DispatchQueue(label: "vellum") // everything below happens here, one thing at a time
var keys = false, mouse = false
var count: UInt32 = 0, place = CGPoint(x: CGFloat.infinity, y: 0)

func pressed() -> UInt32 { CGEventSource.counterForEventType(.combinedSessionState, eventType: .keyDown) }

// Chrome's format: the length in 4 bytes, then the message.
func send(_ message: [String: Any]) {
  guard let body = try? JSONSerialization.data(withJSONObject: message) else { return }
  var size = UInt32(body.count)
  FileHandle.standardOutput.write(Data(bytes: &size, count: 4) + body)
}
func read(_ length: Int) -> Data? {
  var all = Data()
  while all.count < length {
    let part = FileHandle.standardInput.readData(ofLength: length - all.count)
    if part.isEmpty { return nil } // Chrome has gone
    all.append(part)
  }
  return all
}

func look() {
  var news: [String: Any] = [:]
  if keys {
    let now = pressed(), more = now &- count
    count = now
    if more > 0 && more < 1000 { news["n"] = Int(more) }
  }
  if mouse, let at = CGEvent(source: nil)?.location, at != place {
    place = at
    news["x"] = Double(at.x); news["y"] = Double(at.y)
  }
  if !news.isEmpty { send(news) }
}

signal(SIGPIPE, SIG_DFL) // ends quietly if Chrome closes the pipe while it writes
let timer = DispatchSource.makeTimerSource(queue: work)
timer.schedule(deadline: .now(), repeating: .milliseconds(33), leeway: .milliseconds(5))
timer.setEventHandler(handler: look)
var ticking = false

while let head = read(4) {
  let length = head.enumerated().reduce(0) { $0 | Int($1.element) << (8 * $1.offset) }
  guard length < 10_000, let body = read(length) else { break }
  let wish = (try? JSONSerialization.jsonObject(with: body)) as? [String: Any] ?? [:]
  work.sync {
    if !keys { count = pressed() } // what was typed before doesn't count
    keys = wish["keys"] as? Bool ?? false
    mouse = wish["mouse"] as? Bool ?? false
    place.x = .infinity
    send(["version": version])
    if (keys || mouse) != ticking { ticking.toggle(); if ticking { timer.resume() } else { timer.suspend() } }
  }
}
exit(0)
