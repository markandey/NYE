/* ES5 polyfills for older TV browsers. Safe to load before the app bundle. */
(function (root) {
  if (!String.prototype.padStart) {
    String.prototype.padStart = function (targetLength, padString) {
      var str = String(this);
      var target = targetLength >> 0;
      var pad = padString === undefined ? " " : String(padString);
      if (str.length >= target || pad.length === 0) return str;
      target = target - str.length;
      var filler = "";
      while (filler.length < target) filler += pad;
      return filler.slice(0, target) + str;
    };
  }

  if (!String.prototype.padEnd) {
    String.prototype.padEnd = function (targetLength, padString) {
      var str = String(this);
      var target = targetLength >> 0;
      var pad = padString === undefined ? " " : String(padString);
      if (str.length >= target || pad.length === 0) return str;
      target = target - str.length;
      var filler = "";
      while (filler.length < target) filler += pad;
      return str + filler.slice(0, target);
    };
  }

  if (!String.prototype.startsWith) {
    String.prototype.startsWith = function (search, pos) {
      var start = pos > 0 ? pos | 0 : 0;
      return this.substring(start, start + search.length) === search;
    };
  }

  if (!String.prototype.endsWith) {
    String.prototype.endsWith = function (search, length) {
      var str = String(this);
      var end = length === undefined || length > str.length ? str.length : length;
      var start = end - search.length;
      return start >= 0 && str.substring(start, end) === search;
    };
  }

  if (!String.prototype.includes) {
    String.prototype.includes = function (search, start) {
      return this.indexOf(search, start || 0) !== -1;
    };
  }

  if (!Array.prototype.includes) {
    Array.prototype.includes = function (search, fromIndex) {
      var list = Object(this);
      var len = list.length >>> 0;
      var i = fromIndex | 0;
      if (i < 0) i = Math.max(len + i, 0);
      for (; i < len; i += 1) {
        if (list[i] === search || (search !== search && list[i] !== list[i])) return true;
      }
      return false;
    };
  }

  if (!Array.prototype.find) {
    Array.prototype.find = function (predicate, thisArg) {
      var list = Object(this);
      var len = list.length >>> 0;
      for (var i = 0; i < len; i += 1) {
        if (predicate.call(thisArg, list[i], i, list)) return list[i];
      }
      return undefined;
    };
  }

  if (!Array.from) {
    Array.from = function (source, mapFn, thisArg) {
      var list = Object(source);
      var len = list.length >>> 0;
      var out = new Array(len);
      for (var i = 0; i < len; i += 1) {
        out[i] = mapFn ? mapFn.call(thisArg, list[i], i) : list[i];
      }
      return out;
    };
  }

  if (root.NodeList && !NodeList.prototype.forEach) {
    NodeList.prototype.forEach = Array.prototype.forEach;
  }

  if (root.Element && !Element.prototype.closest) {
    Element.prototype.closest = function (selector) {
      var node = this;
      while (node && node.nodeType === 1) {
        if (node.matches && node.matches(selector)) return node;
        node = node.parentElement || node.parentNode;
      }
      return null;
    };
  }

  if (root.Element && !Element.prototype.matches) {
    Element.prototype.matches =
      Element.prototype.matchesSelector ||
      Element.prototype.msMatchesSelector ||
      Element.prototype.webkitMatchesSelector ||
      function (selector) {
        var matches = (this.document || this.ownerDocument).querySelectorAll(selector);
        var i = matches.length;
        while (--i >= 0 && matches.item(i) !== this) {}
        return i > -1;
      };
  }

  if (!Object.assign) {
    Object.assign = function (target) {
      if (target == null) throw new TypeError("Cannot convert undefined or null to object");
      var to = Object(target);
      for (var i = 1; i < arguments.length; i += 1) {
        var next = arguments[i];
        if (next == null) continue;
        for (var key in next) {
          if (Object.prototype.hasOwnProperty.call(next, key)) to[key] = next[key];
        }
      }
      return to;
    };
  }

  if (!Number.isFinite) {
    Number.isFinite = function (value) {
      return typeof value === "number" && isFinite(value);
    };
  }
})(typeof window !== "undefined" ? window : this);
