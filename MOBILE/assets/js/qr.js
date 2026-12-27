/* ==========================================================================
   Minimal QR Code encoder (byte mode, error correction level M, versions 1–6)
   No dependencies. Used for the scholar verification QR on the ID screen.
   ========================================================================== */
(function (global) {
  'use strict';

  // Error correction level M block layout for versions 1–6.
  const VERSIONS = {
    1: { size: 21, dataCodewords: 16, blocks: [16], ecPerBlock: 10 },
    2: { size: 25, dataCodewords: 28, blocks: [28], ecPerBlock: 16 },
    3: { size: 29, dataCodewords: 44, blocks: [44], ecPerBlock: 26 },
    4: { size: 33, dataCodewords: 64, blocks: [32, 32], ecPerBlock: 18 },
    5: { size: 37, dataCodewords: 86, blocks: [43, 43], ecPerBlock: 24 },
    6: { size: 41, dataCodewords: 108, blocks: [27, 27, 27, 27], ecPerBlock: 16 }
  };

  // Alignment pattern centre coordinates for versions 2–6.
  const ALIGNMENT = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34] };

  function utf8Bytes(str) {
    const out = [];
    const encoded = unescape(encodeURIComponent(str));
    for (let i = 0; i < encoded.length; i++) out.push(encoded.charCodeAt(i));
    return out;
  }

  function getBit(x, i) { return ((x >>> i) & 1) !== 0; }

  /* ------------------------------------------------------------ Reed–Solomon */

  function gfMultiply(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11D);
      z ^= ((y >>> i) & 1) * x;
    }
    return z & 0xFF;
  }

  function rsDivisor(degree) {
    const result = new Uint8Array(degree);
    result[degree - 1] = 1;
    let root = 1;
    for (let i = 0; i < degree; i++) {
      for (let j = 0; j < degree; j++) {
        result[j] = gfMultiply(result[j], root);
        if (j + 1 < degree) result[j] ^= result[j + 1];
      }
      root = gfMultiply(root, 0x02);
    }
    return result;
  }

  function rsRemainder(data, divisor) {
    const result = new Uint8Array(divisor.length);
    for (let k = 0; k < data.length; k++) {
      const factor = data[k] ^ result[0];
      result.copyWithin(0, 1);
      result[result.length - 1] = 0;
      for (let i = 0; i < divisor.length; i++) {
        result[i] ^= gfMultiply(divisor[i], factor);
      }
    }
    return result;
  }

  /* ------------------------------------------------------------------ encoder */

  function encodeData(bytes, version) {
    const spec = VERSIONS[version];
    const capacityBits = spec.dataCodewords * 8;
    const bits = [];
    function appendBits(value, length) {
      for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
    }
    appendBits(4, 4);                 // byte mode
    appendBits(bytes.length, 8);      // character count (versions 1–9)
    bytes.forEach(function (b) { appendBits(b, 8); });
    appendBits(0, Math.min(4, capacityBits - bits.length)); // terminator
    while (bits.length % 8 !== 0) bits.push(0);

    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let value = 0;
      for (let j = 0; j < 8; j++) value = (value << 1) | bits[i + j];
      data.push(value);
    }
    const pads = [0xEC, 0x11];
    for (let i = 0; data.length < spec.dataCodewords; i++) data.push(pads[i % 2]);
    return data;
  }

  function addEccAndInterleave(data, version) {
    const spec = VERSIONS[version];
    const divisor = rsDivisor(spec.ecPerBlock);
    const dataBlocks = [];
    const eccBlocks = [];
    let offset = 0;
    spec.blocks.forEach(function (len) {
      const block = data.slice(offset, offset + len);
      offset += len;
      dataBlocks.push(block);
      eccBlocks.push(Array.prototype.slice.call(rsRemainder(block, divisor)));
    });
    const result = [];
    const maxData = Math.max.apply(null, spec.blocks);
    for (let i = 0; i < maxData; i++) {
      for (let b = 0; b < dataBlocks.length; b++) {
        if (i < dataBlocks[b].length) result.push(dataBlocks[b][i]);
      }
    }
    for (let i = 0; i < spec.ecPerBlock; i++) {
      for (let b = 0; b < eccBlocks.length; b++) result.push(eccBlocks[b][i]);
    }
    return result;
  }

  /* ------------------------------------------------------------------- matrix */

  function buildMatrix(text, forceMask) {
    const bytes = utf8Bytes(text);
    let version = 0;
    for (let v = 1; v <= 6; v++) {
      if (bytes.length + 2 <= VERSIONS[v].dataCodewords) { version = v; break; }
    }
    if (!version) throw new Error('QR payload is too long for this encoder (max 106 bytes)');

    const spec = VERSIONS[version];
    const size = spec.size;
    const modules = [];
    const isFunction = [];
    for (let y = 0; y < size; y++) {
      modules.push(new Array(size).fill(false));
      isFunction.push(new Array(size).fill(false));
    }

    function setFn(x, y, dark) {
      if (x < 0 || y < 0 || x >= size || y >= size) return;
      modules[y][x] = !!dark;
      isFunction[y][x] = true;
    }

    function drawFinder(cx, cy) {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const dist = Math.max(Math.abs(dx), Math.abs(dy));
          setFn(cx + dx, cy + dy, dist !== 2 && dist !== 4);
        }
      }
    }

    function drawAlignment(cx, cy) {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          setFn(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }

    // Finder patterns with separators.
    drawFinder(3, 3);
    drawFinder(size - 4, 3);
    drawFinder(3, size - 4);

    // Alignment patterns.
    const pos = ALIGNMENT[version];
    for (let i = 0; i < pos.length; i++) {
      for (let j = 0; j < pos.length; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === pos.length - 1) || (i === pos.length - 1 && j === 0)) continue;
        drawAlignment(pos[i], pos[j]);
      }
    }

    // Timing patterns.
    for (let i = 0; i < size; i++) {
      if (!isFunction[6][i]) setFn(i, 6, i % 2 === 0);
      if (!isFunction[i][6]) setFn(6, i, i % 2 === 0);
    }

    function drawFormatBits(mask) {
      const data = (0 << 3) | mask; // error correction level M = 00
      let rem = data;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const bits = ((data << 10) | rem) ^ 0x5412;

      for (let i = 0; i <= 5; i++) setFn(8, i, getBit(bits, i));
      setFn(8, 7, getBit(bits, 6));
      setFn(8, 8, getBit(bits, 7));
      setFn(7, 8, getBit(bits, 8));
      for (let i = 9; i < 15; i++) setFn(14 - i, 8, getBit(bits, i));

      for (let i = 0; i < 8; i++) setFn(size - 1 - i, 8, getBit(bits, i));
      for (let i = 8; i < 15; i++) setFn(8, size - 15 + i, getBit(bits, i));

      setFn(8, size - 8, true); // fixed dark module
    }

    drawFormatBits(0); // reserves the format area as function modules

    // Place data bits in the zig-zag pattern.
    const codewords = addEccAndInterleave(encodeData(bytes, version), version);
    let bitIndex = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? size - 1 - vert : vert;
          if (!isFunction[y][x] && bitIndex < codewords.length * 8) {
            modules[y][x] = getBit(codewords[bitIndex >>> 3], 7 - (bitIndex & 7));
            bitIndex++;
          }
        }
      }
    }

    function maskBit(mask, x, y) {
      switch (mask) {
        case 0: return (x + y) % 2 === 0;
        case 1: return y % 2 === 0;
        case 2: return x % 3 === 0;
        case 3: return (x + y) % 3 === 0;
        case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
        case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
        case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
        case 7: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
      }
      return false;
    }

    function applyMask(mask) {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (!isFunction[y][x] && maskBit(mask, x, y)) modules[y][x] = !modules[y][x];
        }
      }
    }

    function penaltyScore() {
      let result = 0;
      const n = size;

      // Rule 1: runs of five or more same-colour modules in a row or column.
      for (let y = 0; y < n; y++) {
        let runColor = false, runLen = 0;
        for (let x = 0; x < n; x++) {
          if (modules[y][x] === runColor) {
            runLen++;
            if (runLen === 5) result += 3;
            else if (runLen > 5) result += 1;
          } else {
            runColor = modules[y][x];
            runLen = 1;
          }
        }
      }
      for (let x = 0; x < n; x++) {
        let runColor = false, runLen = 0;
        for (let y = 0; y < n; y++) {
          if (modules[y][x] === runColor) {
            runLen++;
            if (runLen === 5) result += 3;
            else if (runLen > 5) result += 1;
          } else {
            runColor = modules[y][x];
            runLen = 1;
          }
        }
      }

      // Rule 2: 2×2 blocks of the same colour.
      for (let y = 0; y < n - 1; y++) {
        for (let x = 0; x < n - 1; x++) {
          const c = modules[y][x];
          if (c === modules[y][x + 1] && c === modules[y + 1][x] && c === modules[y + 1][x + 1]) result += 3;
        }
      }

      // Rule 3: finder-like patterns 1011101 0000 or 0000 1011101.
      const patA = [true, false, true, true, true, false, true, false, false, false, false];
      const patB = [false, false, false, false, true, false, true, true, true, false, true];
      function matches(get, start) {
        let a = true, b = true;
        for (let i = 0; i < 11; i++) {
          const v = get(start + i);
          if (v !== patA[i]) a = false;
          if (v !== patB[i]) b = false;
        }
        return (a ? 1 : 0) + (b ? 1 : 0);
      }
      for (let y = 0; y < n; y++) {
        for (let x = 0; x <= n - 11; x++) {
          result += 40 * matches(function (i) { return modules[y][i]; }, x);
        }
      }
      for (let x = 0; x < n; x++) {
        for (let y = 0; y <= n - 11; y++) {
          result += 40 * matches(function (i) { return modules[i][x]; }, y);
        }
      }

      // Rule 4: balance of dark and light modules.
      let dark = 0;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (modules[y][x]) dark++;
      const total = n * n;
      const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
      result += Math.max(0, k) * 10;
      return result;
    }

    // Pick the mask with the lowest penalty.
    let bestMask = 0;
    let bestScore = Infinity;
    if (forceMask != null) {
      bestMask = forceMask;
    } else {
      for (let mask = 0; mask < 8; mask++) {
        applyMask(mask);
        drawFormatBits(mask);
        const score = penaltyScore();
        if (score < bestScore) { bestScore = score; bestMask = mask; }
        applyMask(mask); // undo
      }
    }
    applyMask(bestMask);
    drawFormatBits(bestMask);

    return { version: version, size: size, modules: modules, mask: bestMask, text: text };
  }

  /* --------------------------------------------------------------------- SVG */

  function toSvg(text, options) {
    options = options || {};
    const qr = buildMatrix(text);
    const n = qr.size;
    const quiet = options.quiet == null ? 4 : options.quiet;
    const dark = options.dark || '#0B1F16';
    const light = options.light || '#FFFFFF';
    let d = '';
    for (let y = 0; y < n; y++) {
      let x = 0;
      while (x < n) {
        if (qr.modules[y][x]) {
          let run = 1;
          while (x + run < n && qr.modules[y][x + run]) run++;
          d += 'M' + (x + quiet) + ' ' + (y + quiet) + 'h' + run + 'v1h-' + run + 'z';
          x += run;
        } else {
          x++;
        }
      }
    }
    const box = n + quiet * 2;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + box + ' ' + box + '" class="qr-svg" role="img" aria-label="' +
      (options.label || 'QR code') + '" shape-rendering="crispEdges">' +
      '<rect width="' + box + '" height="' + box + '" fill="' + light + '"/>' +
      '<path d="' + d + '" fill="' + dark + '"/></svg>';
  }

  function matrix(text) {
    return buildMatrix(text);
  }

  global.QR = { toSvg: toSvg, matrix: matrix, buildMatrix: buildMatrix, version: function (text) { return buildMatrix(text).version; } };
})(window);
