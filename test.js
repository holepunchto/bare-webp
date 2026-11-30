const test = require('brittle')
const webp = require('.')

test('decode .webp', (t) => {
  const image = require('./test/fixtures/grapefruit.webp', {
    with: { type: 'binary' }
  })

  t.comment(webp.decode(image))
})

test('decode animated .webp', (t) => {
  const image = require('./test/fixtures/nyan.webp', {
    with: { type: 'binary' }
  })

  const decoded = webp.decodeAnimated(image)

  for (const frame of decoded.frames) {
    t.comment(frame)
  }
})

test('decode animated .webp, non-animated', (t) => {
  const image = require('./test/fixtures/grapefruit.webp', {
    with: { type: 'binary' }
  })

  const decoded = webp.decodeAnimated(image)

  for (const frame of decoded.frames) {
    t.comment(frame)
  }
})

test('encode .webp', (t) => {
  const image = require('./test/fixtures/grapefruit.webp', {
    with: { type: 'binary' }
  })

  const decoded = webp.decode(image)

  t.comment(webp.encode(decoded))
})

test('encode .webp with less quality', (t) => {
  const image = require('./test/fixtures/grapefruit.webp', {
    with: { type: 'binary' }
  })

  const decoded = webp.decode(image)
  const encoded = webp.encode(decoded, { quality: 10 })

  t.ok(encoded.byteLength < image.byteLength)
  t.comment(encoded)
})

test('encode animated .webp', (t) => {
  const image = require('./test/fixtures/nyan.webp', {
    with: { type: 'binary' }
  })

  const decoded = webp.decodeAnimated(image)

  t.comment(webp.encodeAnimated(decoded))
})

test('encode animated .webp with less quality', (t) => {
  const image = require('./test/fixtures/nyan.webp', {
    with: { type: 'binary' }
  })

  const decoded = webp.decodeAnimated(image)
  const encoded = webp.encodeAnimated(decoded, { quality: 10 })

  t.ok(encoded.byteLength < image.byteLength)
  t.comment(encoded)
})

test('decode throws on invalid input', (t) => {
  t.exception(() => webp.decode(Buffer.from('not a webp')), /Invalid image/)
})

test('encode throws on invalid dimensions', (t) => {
  t.exception(() => webp.encode({ width: 0, height: 0, data: Buffer.alloc(0) }), /Invalid image/)
})

test('decodeAnimated throws on invalid input', (t) => {
  t.exception(() => webp.decodeAnimated(Buffer.from('not a webp')), /Invalid image/)
})

test('encodeAnimated throws on invalid dimensions', (t) => {
  t.exception(() => webp.encodeAnimated({ width: 0, height: 0, frames: [] }), /Invalid image/)
})

test('encode accepts pixel data in a wider typed array', (t) => {
  const data = Uint8Array.from({ length: 2 * 2 * 4 }, (_, i) => i * 16)

  t.alike(
    webp.encode({ width: 2, height: 2, data: new Uint32Array(data.buffer) }),
    webp.encode({ width: 2, height: 2, data })
  )
})

test('encode rejects data shorter than its dimensions', (t) => {
  t.exception(
    () => webp.encode({ width: 64, height: 64, data: Buffer.alloc(16) }),
    /shorter than its dimensions/
  )
})

test('encodeAnimated rejects a frame shorter than its dimensions', (t) => {
  t.exception(
    () =>
      webp.encodeAnimated({
        width: 64,
        height: 64,
        frames: [{ data: Buffer.alloc(16), timestamp: 0 }]
      }),
    /shorter than its dimensions/
  )
})

test('decode rejects dimensions past the limit before decoding', (t) => {
  const image = Buffer.from(
    require('./test/fixtures/grapefruit.webp', {
      with: { type: 'binary' }
    })
  )

  // The VP8 frame header stores each 14-bit dimension at offset 26 and 28.
  image.writeUInt16LE(16383, 26)
  image.writeUInt16LE(16383, 28)

  t.exception(() => webp.decode(image), /dimensions exceed maximum/)
})

test('decodeAnimated rejects a canvas past the limit before decoding', (t) => {
  const image = Buffer.from(
    require('./test/fixtures/nyan.webp', {
      with: { type: 'binary' }
    })
  )

  // The VP8X chunk stores the canvas size less one as two 24-bit fields.
  image.writeUIntLE(32767, 24, 3)
  image.writeUIntLE(32767, 27, 3)

  t.exception(() => webp.decodeAnimated(image), /dimensions exceed maximum/)
})

test('decodeAnimated() honours a pixel budget', (t) => {
  const image = require('./test/fixtures/nyan.webp', {
    with: { type: 'binary' }
  })

  const { frames } = webp.decodeAnimated(image, { maxPixels: 476 * 280 * 3 })

  let count = 0

  t.exception(() => {
    for (const frame of frames) count++
  }, /exceeds maximum decoded size/)

  t.is(count, 3)
})

test('decodeAnimated() streams past the budget when it is lifted', (t) => {
  const image = require('./test/fixtures/nyan.webp', {
    with: { type: 'binary' }
  })

  const { frames } = webp.decodeAnimated(image, { maxPixels: 0 })

  t.is([...frames].length, 12)
})
