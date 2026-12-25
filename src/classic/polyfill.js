/* what Safari 9 and older are missing, only the parts used here */
(function () {
  function put(o, n, f) { if (!o[n]) try { Object.defineProperty(o, n, {value: f, configurable: true, writable: true}); } catch (e) { o[n] = f; } }
  var A = Array.prototype, U = Uint8Array.prototype, S = String.prototype;
  put(Uint8Array, 'from', function (s, f) { var n = s.length, u = new Uint8Array(n), i; for (i = 0; i < n; i++) u[i] = f ? f(typeof s === 'string' ? s.charAt(i) : s[i], i) : s[i]; return u; });
  put(Array, 'from', function (s, f) { var n = s.length || 0, a = [], i; for (i = 0; i < n; i++) a.push(f ? f(s[i], i) : s[i]); return a; });
  put(U, 'fill', function (v, a, b) { a = a || 0; b = b === undefined ? this.length : b; for (; a < b; a++) this[a] = v; return this; }); put(A, 'fill', function (v, a, b) { a = a || 0; b = b === undefined ? this.length : b; for (; a < b; a++) this[a] = v; return this; });
  put(U, 'slice', function (a, b) { return new Uint8Array(this.subarray(a || 0, b === undefined ? this.length : b)); }); put(Uint16Array.prototype, 'fill', U.fill); put(Int32Array.prototype, 'fill', U.fill);
  put(U, 'some', A.some); put(U, 'forEach', A.forEach);
  put(U, 'copyWithin', function (t, a) { for (var i = a; i < this.length; i++) this[t + i - a] = this[i]; return this; });
  put(A, 'find', function (f) { for (var i = 0; i < this.length; i++) if (f(this[i], i)) return this[i]; }); put(A, 'includes', function (v) { return this.indexOf(v) >= 0; }); put(S, 'includes', function (v) { return this.indexOf(v) >= 0; });
  put(S, 'padStart', function (n, c) { var s = String(this); while (s.length < n) s = c + s; return s; }); put(S, 'repeat', function (n) { var s = '', i; for (i = 0; i < n; i++) s += this; return s; });
  put(Math, 'imul', function (a, b) { var h = a >>> 16, l = a & 65535; return l * b + ((h * (b & 65535) << 16) >>> 0) | 0; });
  if (typeof Map === 'undefined' || !Map.prototype.forEach) { window.Map = function () { this.o = {}; this.size = 0; }; Map.prototype = {has: function (k) { return Object.prototype.hasOwnProperty.call(this.o, k); }, get: function (k) { return this.o[k]; }, set: function (k, v) { if (!this.has(k)) this.size++; this.o[k] = v; return this; }}; }
  if (!window.TextEncoder) { window.TextEncoder = function () {}; TextEncoder.prototype.encode = function (s) { var t = unescape(encodeURIComponent(s)), u = new Uint8Array(t.length), i; for (i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; }; }
  if (!window.TextDecoder) { window.TextDecoder = function () {}; TextDecoder.prototype.decode = function (u) { var s = '', i; for (i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); try { return decodeURIComponent(escape(s)); } catch (e) { return s; } }; }
})();
