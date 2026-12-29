// node_modules/@lit/reactive-element/css-tag.js
var o = globalThis, p = o.ShadowRoot && (o.ShadyCSS === void 0 || o.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, m = Symbol(), h = /* @__PURE__ */ new WeakMap(), i = class {
	constructor(e, t, n) {
		if (this._$cssResult$ = !0, n !== m) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
		this.cssText = e, this.t = t;
	}
	get styleSheet() {
		let e = this.o, t = this.t;
		if (p && e === void 0) {
			let n = t !== void 0 && t.length === 1;
			n && (e = h.get(t)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), n && h.set(t, e));
		}
		return e;
	}
	toString() {
		return this.cssText;
	}
}, a = (e) => new i(typeof e == "string" ? e : e + "", void 0, m), e = (e, ...t) => new i(e.length === 1 ? e[0] : t.reduce((t, n, r) => t + ((e) => {
	if (!0 === e._$cssResult$) return e.cssText;
	if (typeof e == "number") return e;
	throw Error("Value passed to 'css' function must be a 'css' function result: " + e + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
})(n) + e[r + 1], e[0]), e, m), s = (e, t) => {
	if (p) e.adoptedStyleSheets = t.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
	else for (let n of t) {
		let t = document.createElement("style"), r = o.litNonce;
		r !== void 0 && t.setAttribute("nonce", r), t.textContent = n.cssText, e.appendChild(t);
	}
}, c = p ? (e) => e : (e) => e instanceof CSSStyleSheet ? ((e) => {
	let t = "";
	for (let n of e.cssRules) t += n.cssText;
	return a(t);
})(e) : e, 
// node_modules/@lit/reactive-element/reactive-element.js
{ is: l, defineProperty: u, getOwnPropertyDescriptor: d, getOwnPropertyNames: f, getOwnPropertySymbols: ee, getPrototypeOf: te } = Object, t = globalThis, n = t.trustedTypes, ne = n ? n.emptyScript : "", r = t.reactiveElementPolyfillSupport, g = (e, t) => e, _ = {
	toAttribute(e, t) {
		switch (t) {
			case Boolean:
				e = e ? ne : null;
				break;
			case Object:
			case Array: e = e == null ? e : JSON.stringify(e);
		}
		return e;
	},
	fromAttribute(e, t) {
		let n = e;
		switch (t) {
			case Boolean:
				n = e !== null;
				break;
			case Number:
				n = e === null ? null : Number(e);
				break;
			case Object:
			case Array: try {
				n = JSON.parse(e);
			} catch {
				n = null;
			}
		}
		return n;
	}
}, v = (e, t) => !l(e, t), y = {
	attribute: !0,
	type: String,
	converter: _,
	reflect: !1,
	useDefault: !1,
	hasChanged: v
};
Symbol.metadata ??= Symbol("metadata"), t.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var b = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ??= []).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = y) {
		if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
			let n = Symbol(), r = this.getPropertyDescriptor(e, n, t);
			r !== void 0 && u(this.prototype, e, r);
		}
	}
	static getPropertyDescriptor(e, t, n) {
		let { get: r, set: i } = d(this.prototype, e) ?? {
			get() {
				return this[t];
			},
			set(e) {
				this[t] = e;
			}
		};
		return {
			get: r,
			set(t) {
				let a = r?.call(this);
				i?.call(this, t), this.requestUpdate(e, a, n);
			},
			configurable: !0,
			enumerable: !0
		};
	}
	static getPropertyOptions(e) {
		return this.elementProperties.get(e) ?? y;
	}
	static _$Ei() {
		if (this.hasOwnProperty(g("elementProperties"))) return;
		let e = te(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(g("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(g("properties"))) {
			let e = this.properties, t = [...f(e), ...ee(e)];
			for (let n of t) this.createProperty(n, e[n]);
		}
		let e = this[Symbol.metadata];
		if (e !== null) {
			let t = litPropertyMetadata.get(e);
			if (t !== void 0) for (let [e, n] of t) this.elementProperties.set(e, n);
		}
		this._$Eh = /* @__PURE__ */ new Map();
		for (let [e, t] of this.elementProperties) {
			let n = this._$Eu(e, t);
			n !== void 0 && this._$Eh.set(n, e);
		}
		this.elementStyles = this.finalizeStyles(this.styles);
	}
	static finalizeStyles(e) {
		let t = [];
		if (Array.isArray(e)) {
			let n = new Set(e.flat(1 / 0).reverse());
			for (let e of n) t.unshift(c(e));
		} else e !== void 0 && t.push(c(e));
		return t;
	}
	static _$Eu(e, t) {
		let n = t.attribute;
		return !1 === n ? void 0 : typeof n == "string" ? n : typeof e == "string" ? e.toLowerCase() : void 0;
	}
	constructor() {
		super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
	}
	_$Ev() {
		this._$ES = new Promise((e) => this.enableUpdating = e), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((e) => e(this));
	}
	addController(e) {
		(this._$EO ??= /* @__PURE__ */ new Set()).add(e), this.renderRoot !== void 0 && this.isConnected && e.hostConnected?.();
	}
	removeController(e) {
		this._$EO?.delete(e);
	}
	_$E_() {
		let e = /* @__PURE__ */ new Map(), t = this.constructor.elementProperties;
		for (let n of t.keys()) this.hasOwnProperty(n) && (e.set(n, this[n]), delete this[n]);
		e.size > 0 && (this._$Ep = e);
	}
	createRenderRoot() {
		let e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
		return s(e, this.constructor.elementStyles), e;
	}
	connectedCallback() {
		this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
	}
	enableUpdating(e) {}
	disconnectedCallback() {
		this._$EO?.forEach((e) => e.hostDisconnected?.());
	}
	attributeChangedCallback(e, t, n) {
		this._$AK(e, n);
	}
	_$ET(e, t) {
		let n = this.constructor.elementProperties.get(e), r = this.constructor._$Eu(e, n);
		if (r !== void 0 && !0 === n.reflect) {
			let i = (n.converter?.toAttribute === void 0 ? _ : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? _ : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ??= a.getPropertyOptions(e), !((n.hasChanged ?? v)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
			this.C(e, t, n);
		}
		!1 === this.isUpdatePending && (this._$ES = this._$EP());
	}
	C(e, t, { useDefault: n, reflect: r, wrapped: i }, a) {
		n && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, a ?? t ?? this[e]), !0 !== i || a !== void 0) || (this._$AL.has(e) || (this.hasUpdated || n || (t = void 0), this._$AL.set(e, t)), !0 === r && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
	}
	async _$EP() {
		this.isUpdatePending = !0;
		try {
			await this._$ES;
		} catch (e) {
			Promise.reject(e);
		}
		let e = this.scheduleUpdate();
		return e != null && await e, !this.isUpdatePending;
	}
	scheduleUpdate() {
		return this.performUpdate();
	}
	performUpdate() {
		if (!this.isUpdatePending) return;
		if (!this.hasUpdated) {
			if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
				for (let [e, t] of this._$Ep) this[e] = t;
				this._$Ep = void 0;
			}
			let e = this.constructor.elementProperties;
			if (e.size > 0) for (let [t, n] of e) {
				let { wrapped: e } = n, r = this[t];
				!0 !== e || this._$AL.has(t) || r === void 0 || this.C(t, void 0, n, r);
			}
		}
		let e = !1, t = this._$AL;
		try {
			(e = this.shouldUpdate(t)) ? (this.willUpdate(t), this._$EO?.forEach((e) => e.hostUpdate?.()), this.update(t)) : this._$EM();
		} catch (t) {
			throw e = !1, this._$EM(), t;
		}
		e && this._$AE(t);
	}
	willUpdate(e) {}
	_$AE(e) {
		this._$EO?.forEach((e) => e.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
	}
	_$EM() {
		this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
	}
	get updateComplete() {
		return this.getUpdateComplete();
	}
	getUpdateComplete() {
		return this._$ES;
	}
	shouldUpdate(e) {
		return !0;
	}
	update(e) {
		this._$Eq &&= this._$Eq.forEach((e) => this._$ET(e, this[e])), this._$EM();
	}
	updated(e) {}
	firstUpdated(e) {}
};
b.elementStyles = [], b.shadowRootOptions = { mode: "open" }, b[g("elementProperties")] = /* @__PURE__ */ new Map(), b[g("finalized")] = /* @__PURE__ */ new Map(), r?.({ ReactiveElement: b }), (t.reactiveElementVersions ??= []).push("2.1.2");
// node_modules/lit-html/lit-html.js
var x = globalThis, S = (e) => e, C = x.trustedTypes, re = C ? C.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, ie = "$lit$", w = `lit$${Math.random().toFixed(9).slice(2)}$`, ae = "?" + w, oe = `<${ae}>`, T = document, E = () => T.createComment(""), D = (e) => e === null || typeof e != "object" && typeof e != "function", se = Array.isArray, ce = "[ 	\n\f\r]", O = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, le = /-->/g, ue = />/g, k = RegExp(`>|${ce}(?:([^\\s"'>=/]+)(${ce}*=${ce}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), de = /'/g, et = /"/g, tt = /^(?:script|style|textarea|title)$/i, nt = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), A = nt(1), j = nt(2), M = Symbol.for("lit-noChange"), N = Symbol.for("lit-nothing"), rt = /* @__PURE__ */ new WeakMap(), P = T.createTreeWalker(T, 129);
function it(e, t) {
	if (!se(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return re === void 0 ? t : re.createHTML(t);
}
var at = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = O;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, (c = o.exec(n)) !== null);) u = o.lastIndex, o === O ? c[1] === "!--" ? o = le : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = k) : (tt.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = k) : o = ue : o === k ? c[0] === ">" ? (o = i ?? O, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? k : c[3] === "\"" ? et : de) : o === et || o === de ? o = k : o === le || o === ue ? o = O : (o = k, i = void 0);
		let d = o === k && e[t + 1].startsWith("/>") ? " " : "";
		a += o === O ? n + oe : l >= 0 ? (r.push(s), n.slice(0, l) + ie + n.slice(l) + w + d) : n + w + (l === -2 ? t : d);
	}
	return [it(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, F = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = at(t, n);
		if (this.el = e.createElement(l, r), P.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = P.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(ie)) {
					let t = u[o++], n = i.getAttribute(e).split(w), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? st : r[1] === "?" ? ct : r[1] === "@" ? lt : R
					}), i.removeAttribute(e);
				} else e.startsWith(w) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (tt.test(i.tagName)) {
					let e = i.textContent.split(w), t = e.length - 1;
					if (t > 0) {
						i.textContent = C ? C.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], E()), P.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], E());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === ae) c.push({
					type: 2,
					index: a
				});
				else {
					let e = -1;
					for (; (e = i.data.indexOf(w, e + 1)) !== -1;) c.push({
						type: 7,
						index: a
					}), e += w.length - 1;
				}
			}
			a++;
		}
	}
	static createElement(e, t) {
		let n = T.createElement("template");
		return n.innerHTML = e, n;
	}
};
function I(e, t, n = e, r) {
	if (t === M) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = D(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e))._$AT(e, n, r), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = I(e, i._$AS(e, t.values), i, r)), t;
}
var ot = class {
	constructor(e, t) {
		this._$AV = [], this._$AN = void 0, this._$AD = e, this._$AM = t;
	}
	get parentNode() {
		return this._$AM.parentNode;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	u(e) {
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? T).importNode(t, !0);
		P.currentNode = r;
		let i = P.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new L(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new ut(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = P.nextNode(), a++);
		}
		return P.currentNode = T, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, L = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = N, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
	}
	get parentNode() {
		let e = this._$AA.parentNode, t = this._$AM;
		return t !== void 0 && e?.nodeType === 11 && (e = t.parentNode), e;
	}
	get startNode() {
		return this._$AA;
	}
	get endNode() {
		return this._$AB;
	}
	_$AI(e, t = this) {
		e = I(this, e, t), D(e) ? e === N || e == null || e === "" ? (this._$AH !== N && this._$AR(), this._$AH = N) : e !== this._$AH && e !== M && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? ((e) => se(e) || typeof e?.[Symbol.iterator] == "function")(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== N && D(this._$AH) ? this._$AA.nextSibling.data = e : this.T(T.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = F.createElement(it(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new ot(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = rt.get(e.strings);
		return t === void 0 && rt.set(e.strings, t = new F(e)), t;
	}
	k(t) {
		se(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(E()), this.O(E()), this, this.options)) : r = n[i], r._$AI(a), i++;
		i < n.length && (this._$AR(r && r._$AB.nextSibling, i), n.length = i);
	}
	_$AR(e = this._$AA.nextSibling, t) {
		for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
			let t = S(e).nextSibling;
			S(e).remove(), e = t;
		}
	}
	setConnected(e) {
		this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
	}
}, R = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = N, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = N;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = I(this, e, t, 0), (a = !D(e) || e !== this._$AH && e !== M) && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) (s = I(this, r[n + o], t, o)) === M && (s = this._$AH[o]), a ||= !D(s) || s !== this._$AH[o], s === N ? e = N : e !== N && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === N ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, st = class extends R {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === N ? void 0 : e;
	}
}, ct = class extends R {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== N);
	}
}, lt = class extends R {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = I(this, e, t, 0) ?? N) === M) return;
		let n = this._$AH, r = e === N && n !== N || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== N && (n === N || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, ut = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		I(this, e);
	}
};
(0, x.litHtmlPolyfillSupport)?.(F, L), (x.litHtmlVersions ??= []).push("3.3.3");
var dt = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new L(t.insertBefore(E(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, 
// node_modules/lit-element/lit-element.js
z = globalThis, B = class extends b {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = dt(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return M;
	}
};
B._$litElement$ = !0, B.finalized = !0, z.litElementHydrateSupport?.({ LitElement: B }), (0, z.litElementPolyfillSupport)?.({ LitElement: B }), (z.litElementVersions ??= []).push("4.2.2");
function V(e, t) {
	let n = new Set(t);
	for (let t = 1; t < 1e5; t += 1) {
		let r = `${e}_${t}`;
		if (!n.has(r)) return r;
	}
	return `${e}_${Date.now()}`;
}
function en(e, t) {
	let n = e;
	for (let e of t) {
		if (n == null) return;
		n = n[e];
	}
	return n;
}
function tn(e) {
	if (e.type === "rect") return Math.max(0, e.width) * Math.max(0, e.height);
	if (e.type === "circle") {
		let t = Math.max(0, Math.min(360, e.sweep_deg ?? 360));
		return Math.PI * e.radius * e.radius * (t / 360);
	}
	let t = 0;
	for (let n = 0; n < e.points.length; n += 1) {
		let [r, i] = e.points[n], [a, o] = e.points[(n + 1) % e.points.length];
		t += r * o - a * i;
	}
	return Math.abs(t) / 2;
}
function nn(e) {
	return e === "circle" ? {
		type: "circle",
		x: 0,
		y: 0,
		radius: 3,
		sweep_deg: 360,
		azimuth_deg: 0
	} : e === "polygon" ? {
		type: "polygon",
		points: [
			[0, 0],
			[5, 0],
			[5, 5],
			[0, 5]
		]
	} : {
		type: "rect",
		x: 0,
		y: 0,
		width: 5,
		height: 5
	};
}
function H(e) {
	return e.kind === "zone" ? Number(e.duration_s) || 0 : e.kind === "serial" ? e.steps.reduce((e, t) => e + H(t), 0) : e.steps.reduce((e, t) => Math.max(e, H(t)), 0);
}
function U(e) {
	if (e == null || !Number.isFinite(e)) return "—";
	let t = Math.round(e), n = Math.floor(t / 3600), r = Math.floor(t % 3600 / 60), i = t % 60;
	return n > 0 ? `${n}h ${String(r).padStart(2, "0")}m` : r > 0 ? `${r}m ${String(i).padStart(2, "0")}s` : `${i}s`;
}
function W(e, t = 1) {
	return e == null || !Number.isFinite(e) ? "—" : String(Number(e.toFixed(t)));
}
function rn(e) {
	return (e.emitters ?? []).reduce((e, t) => e + (Number(t.flow_lpm) || 0), 0);
}
// src/geometry.ts
function an(e) {
	if (e.type === "rect") {
		let t = (e.rotation_deg ?? 0) * Math.PI / 180;
		if (Math.abs(e.rotation_deg ?? 0) < 1e-9) return {
			minX: Math.min(e.x, e.x + e.width),
			minY: Math.min(e.y, e.y + e.height),
			maxX: Math.max(e.x, e.x + e.width),
			maxY: Math.max(e.y, e.y + e.height)
		};
		let n = e.x + e.width / 2, r = e.y + e.height / 2, i = Math.cos(t), a = Math.sin(t), o = [
			[e.x, e.y],
			[e.x + e.width, e.y],
			[e.x + e.width, e.y + e.height],
			[e.x, e.y + e.height]
		].map(([e, t]) => {
			let o = e - n, s = t - r;
			return [n + o * i - s * a, r + o * a + s * i];
		}), s = o.map(([e]) => e), c = o.map(([, e]) => e);
		return {
			minX: Math.min(...s),
			minY: Math.min(...c),
			maxX: Math.max(...s),
			maxY: Math.max(...c)
		};
	}
	if (e.type === "circle") {
		let t = Math.max(0, Math.min(360, e.sweep_deg ?? 360));
		if (t >= 359.999) return {
			minX: e.x - e.radius,
			minY: e.y - e.radius,
			maxX: e.x + e.radius,
			maxY: e.y + e.radius
		};
		let n = (e.azimuth_deg ?? 0) - t / 2, r = (t) => {
			let n = t * Math.PI / 180;
			return [e.x + e.radius * Math.sin(n), e.y - e.radius * Math.cos(n)];
		}, i = [
			[e.x, e.y],
			r(n),
			r(n + t)
		];
		for (let e of [
			0,
			90,
			180,
			270
		]) ((e - n) % 360 + 360) % 360 <= t && i.push(r(e));
		let a = i.map(([e]) => e), o = i.map(([, e]) => e);
		return {
			minX: Math.min(...a),
			minY: Math.min(...o),
			maxX: Math.max(...a),
			maxY: Math.max(...o)
		};
	}
	let t = e.points.map(([e]) => e), n = e.points.map(([, e]) => e);
	return t.length === 0 ? {
		minX: 0,
		minY: 0,
		maxX: 0,
		maxY: 0
	} : {
		minX: Math.min(...t),
		minY: Math.min(...n),
		maxX: Math.max(...t),
		maxY: Math.max(...n)
	};
}
function on(e, t) {
	return e === null ? { ...t } : {
		minX: Math.min(e.minX, t.minX),
		minY: Math.min(e.minY, t.minY),
		maxX: Math.max(e.maxX, t.maxX),
		maxY: Math.max(e.maxY, t.maxY)
	};
}
function sn(e, t, n, r, i) {
	let a = Math.max(0, Math.min(360, r));
	if (a >= 359.999) return `M ${e - n} ${t} A ${n} ${n} 0 1 0 ${e + n} ${t} A ${n} ${n} 0 1 0 ${e - n} ${t} Z`;
	let o = (i - a / 2) * Math.PI / 180, s = (i + a / 2) * Math.PI / 180, c = e + n * Math.sin(o), l = t - n * Math.cos(o), u = e + n * Math.sin(s), d = t - n * Math.cos(s);
	return `M ${e} ${t} L ${c} ${l} A ${n} ${n} 0 ${+(a > 180)} 1 ${u} ${d} Z`;
}
// src/main.ts
var cn, ln = [
	{
		id: "zones",
		label: "Zones"
	},
	{
		id: "areas",
		label: "Areas & Layout"
	},
	{
		id: "controllers",
		label: "Controllers"
	},
	{
		id: "sequences",
		label: "Sequences"
	},
	{
		id: "schedules",
		label: "Schedules"
	},
	{
		id: "hydraulics",
		label: "Hydraulics"
	},
	{
		id: "preview",
		label: "Timeline preview"
	}
], un = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec"
], dn = [
	"Mon",
	"Tue",
	"Wed",
	"Thu",
	"Fri",
	"Sat",
	"Sun"
], er = [
	1,
	2,
	3,
	4,
	5,
	6,
	7,
	8,
	9,
	10,
	11,
	12
], tr = [
	0,
	1,
	2,
	3,
	4,
	5,
	6
], nr = [
	"#1565c0",
	"#2e7d32",
	"#6a1b9a",
	"#ef6c00",
	"#00838f",
	"#ad1457",
	"#4527a0"
];
function rr(e, t) {
	return e.color || nr[t % nr.length];
}
function ir(e) {
	if (e.type === "rect") {
		let t = e.rotation_deg ?? 0, n = t ? `, ${W(t, 1)}°` : "";
		return `${W(e.width, 2)} × ${W(e.height, 2)} m @ (${W(e.x, 2)}, ${W(e.y, 2)})${n}`;
	}
	if (e.type === "circle") {
		let t = e.sweep_deg ?? 360, n = e.azimuth_deg ?? 0;
		return `${t >= 359.999 ? `R ${W(e.radius, 2)} m` : `${W(t, 1)}° @ ${W(n, 1)}° · R ${W(e.radius, 2)} m`} @ (${W(e.x, 2)}, ${W(e.y, 2)})`;
	}
	let t = e.points.map(([e]) => e), n = e.points.map(([, e]) => e), r = Math.min(...t), i = Math.min(...n), a = Math.max(...t) - r, o = Math.max(...n) - i;
	return `${e.points.length} pts · ${W(a, 2)} × ${W(o, 2)} m @ (${W(r, 2)}, ${W(i, 2)})`;
}
function ar(e) {
	return e.type === "rect" ? j`<svg
      class="summary-icon"
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <rect x="2.5" y="4" width="11" height="8" rx="1" />
    </svg>` : e.type === "circle" ? (e.sweep_deg ?? 360) < 359.999 ? j`<svg
        class="summary-icon"
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M4 8L11.79 3.5A9 9 0 0 1 11.79 12.5Z" />
      </svg>` : j`<svg
      class="summary-icon"
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="5.5" />
    </svg>` : j`<svg
    class="summary-icon"
    width="14"
    height="14"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M8 2.5l5 3.2-1.9 6H4.9L3 5.7 8 2.5z" />
  </svg>`;
}
function G(e) {
	return typeof e == "number" && Number.isFinite(e);
}
function or(e) {
	let t = [];
	return G(e.max_flow_lpm) && t.push(`Max ${W(e.max_flow_lpm, 2)} L/min`), G(e.pressure_bar) && t.push(`${W(e.pressure_bar, 2)} bar`), G(e.max_pressure_bar) && t.push(`Max ${W(e.max_pressure_bar, 2)} bar`), G(e.volume_l) && t.push(`${W(e.volume_l, 1)} L`), t.length > 0 ? t.join(" · ") : "No limits configured";
}
function sr(e) {
	let t = [];
	return G(e.max_flow_lpm) && t.push(`Max ${W(e.max_flow_lpm, 2)} L/min`), G(e.length_m) && t.push(`${W(e.length_m, 1)} m`), G(e.diameter_mm) && t.push(`${W(e.diameter_mm, 1)} mm`), t.length > 0 ? t.join(" · ") : "No limits configured";
}
var cr = {
	source: "#1565c0",
	rainwater: "#0097a7",
	reservoir: "#5d4037",
	pump: "#ef6c00",
	manifold: "#6a1b9a"
}, K = {
	source: "Mains source",
	rainwater: "Rainwater tank",
	reservoir: "Reservoir / tank",
	pump: "Pump",
	manifold: "Manifold / junction"
}, lr = /* @__PURE__ */ new Set(["rainwater", "reservoir"]), ur = [
	"source",
	"rainwater",
	"reservoir",
	"pump",
	"manifold"
], q = 54, dr = 142, ei = 236, ti = 72, ni = 26, J = 44, ri = 24;
function ii(e) {
	switch (e) {
		case "source": return j`<path d="M8 2c2.2 2.8 4.1 4.9 4.1 7.1a4.1 4.1 0 0 1-8.2 0C3.9 6.9 5.8 4.8 8 2z" />`;
		case "rainwater": return j`<path d="M4.7 9.2a2.4 2.4 0 0 1-.2-4.8 3.4 3.4 0 0 1 6.4-.7 2.8 2.8 0 0 1 0 5.5z" />
        <path d="M5.3 11.2 4.6 12.7M8 11.2l-.7 1.5M10.7 11.2l-.7 1.5" />`;
		case "reservoir": return j`<ellipse cx="8" cy="4.2" rx="5.3" ry="1.9" />
        <path d="M2.7 4.2v7c0 1 2.4 1.9 5.3 1.9s5.3-.9 5.3-1.9v-7" />`;
		case "pump": return j`<circle cx="8" cy="8" r="5.6" />
        <path d="M6.7 5.5 10.4 8l-3.7 2.5z" fill="currentColor" stroke="none" />`;
		default: return j`<path d="M2.2 8h4M6.2 8 10.5 4.4M6.2 8l4.3 3.6" />
        <circle cx="2.2" cy="8" r="1.2" />
        <circle cx="11.8" cy="3.8" r="1.2" />
        <circle cx="11.8" cy="12.2" r="1.2" />`;
	}
}
function ai(e, t, n) {
	let r = Math.max(3, Math.floor(t / n));
	return e.length > r ? `${e.slice(0, r - 1)}…` : e;
}
var oi = [
	"switch",
	"valve",
	"input_boolean",
	"light",
	"fan"
];
function Y(e) {
	if (!e) return "Unknown error";
	if (typeof e == "string") return e;
	if (e.message && e.code) return `${e.message} (${e.code})`;
	if (e.message) return e.message;
	if (e.error) return e.error;
	try {
		return JSON.stringify(e);
	} catch {
		return String(e);
	}
}
function si(e, t) {
	if (e.kind === "zone") return e.zone_id === t ? null : e;
	let n = e.steps.map((e) => si(e, t)).filter((e) => e !== null);
	return n.length === 0 ? null : {
		kind: e.kind,
		steps: n
	};
}
function X(e, t, n = {}) {
	return A`<input
    type=${n.type ?? "text"}
    class=${n.mono ? "mono" : ""}
    .value=${e ?? ""}
    placeholder=${n.placeholder ?? ""}
    ?disabled=${n.disabled ?? !1}
    @input=${(e) => t(e.target.value)}
  />`;
}
function ci(e, t, n, r = {}) {
	return A`<ha-entity-picker
    .hass=${e}
    .value=${t ?? ""}
    .includeDomains=${r.domains ?? oi}
    .ariaLabel=${r.label ?? ""}
    allow-custom-entity
    @value-changed=${(e) => n(e.detail.value || void 0)}
  ></ha-entity-picker>`;
}
async function li(e) {
	await customElements.whenDefined("ha-entity-picker"), await e.updateComplete;
	let t = e.shadowRoot?.querySelector("ha-generic-picker");
	if (!t) return;
	await customElements.whenDefined("ha-generic-picker"), await t.updateComplete;
	let n = t.shadowRoot?.querySelector("ha-picker-field");
	if (!n) return;
	await customElements.whenDefined("ha-picker-field"), await n.updateComplete;
	let r = n.shadowRoot;
	if (!r || r.querySelector("style[data-irrigate-picker-height]")) return;
	let i = document.createElement("style");
	i.dataset.irrigatePickerHeight = "", i.textContent = "ha-combo-box-item { --ha-combo-box-item-min-height: 36px !important; }", r.appendChild(i);
}
function Z(e, t, n = {}) {
	return A`<input
    type="number"
    .value=${e == null ? "" : String(e)}
    placeholder=${n.placeholder ?? ""}
    step=${n.step ?? "any"}
    min=${n.min ?? N}
    max=${n.max ?? N}
    ?disabled=${n.disabled ?? !1}
    @change=${(e) => t(function(e) {
		if (e.trim() === "") return;
		let t = Number(e);
		return Number.isFinite(t) ? t : void 0;
	}(e.target.value))}
  />`;
}
function ui(e, t, n = {}) {
	return Z(e == null ? void 0 : e / 60, (e) => t(e === void 0 ? void 0 : e * 60), {
		min: 0,
		step: "any",
		...n
	});
}
function Q(e, t, n, r = {}) {
	return A`<select
    ?disabled=${r.disabled ?? !1}
    @change=${(e) => n(e.target.value)}
  >
    ${r.placeholder === void 0 ? N : A`<option value="" ?selected=${!e}>${r.placeholder}</option>`}
    ${t.map((t) => A`<option value=${t.value} ?selected=${e === t.value}>${t.label}</option>`)}
  </select>`;
}
function di(e, t, n) {
	return A`<label class="check">
    <input
      type="checkbox"
      .checked=${e}
      @change=${(e) => t(e.target.checked)}
    />
    <span>${n}</span>
  </label>`;
}
function $(e, t, n) {
	return A`<label class="field">
    <span class="label">${e}</span>
    ${t}
    ${n ? A`<span class="hint">${n}</span>` : N}
  </label>`;
}
var ea = class extends B {
	constructor(...e) {
		super(...e), this.hass = null, this.config = null, this.loading = !0, this.saving = !1, this.dirty = !1, this.error = null, this.status = null, this.warnings = [], this.entryId = null, this.tab = "zones", this.plan = null, this.previewSeq = "", this.previewMode = "scale", this.previewScale = 1, this.previewDurationMin = 10, this.previewLoading = !1, this.previewError = null, this.loadStarted = !1, this.collapsed = /* @__PURE__ */ new Set();
	}
	connectedCallback() {
		super.connectedCallback(), this.maybeLoad();
	}
	willUpdate() {
		this.maybeLoad();
	}
	updated() {
		this.syncEntityPickerHeights();
	}
	syncEntityPickerHeights() {
		for (let e of this.renderRoot.querySelectorAll("ha-entity-picker")) li(e);
	}
	maybeLoad() {
		this.hass && !this.loadStarted && (this.loadStarted = !0, this.load());
	}
	async callWS(e) {
		if (!this.hass || typeof this.hass.callWS != "function") throw Error("Home Assistant connection is not available");
		return await this.hass.callWS(e);
	}
	async load() {
		this.loading = !0, this.error = null;
		try {
			let e = await this.callWS({ type: "irrigate/config/get" });
			this.entryId = e.entry_id, this.config = e.config, this.warnings = e.warnings ?? [], this.dirty = !1, this.status = null, this.plan = null, this.previewError = null, this.ensurePreviewSequence();
		} catch (e) {
			this.error = Y(e);
		} finally {
			this.loading = !1;
		}
	}
	async reload() {
		(!this.dirty || window.confirm("Discard unsaved changes and reload from Home Assistant?")) && await this.load();
	}
	async save() {
		if (this.config && !this.saving) {
			this.saving = !0, this.error = null, this.status = null;
			try {
				let e = await this.callWS({
					type: "irrigate/config/save",
					entry_id: this.entryId ?? void 0,
					config: this.config
				});
				this.config = e.config, this.warnings = e.warnings ?? [], this.dirty = !1, this.status = "Configuration saved", this.ensurePreviewSequence();
			} catch (e) {
				this.error = Y(e);
			} finally {
				this.saving = !1;
			}
		}
	}
	ensurePreviewSequence() {
		let e = this.config?.sequences ?? [];
		e.some((e) => e.id === this.previewSeq) || (this.previewSeq = e[0]?.id ?? "");
	}
	mutate(e) {
		if (!this.config) return;
		let t = (
		// src/factories.ts
		function(e) {
			return JSON.parse(JSON.stringify(e));
		})(this.config);
		e(t), this.config = t, this.dirty = !0, this.status = null, this.error = null, this.plan = null, this.previewError = null;
	}
	setField(e, t) {
		this.mutate((n) => function(e, t, n) {
			if (t.length === 0) return;
			let r = e;
			for (let e = 0; e < t.length - 1; e += 1) {
				let n = t[e];
				(r[n] === null || r[n] === void 0 || typeof r[n] != "object") && (r[n] = typeof t[e + 1] == "number" ? [] : {}), r = r[n];
			}
			let i = t[t.length - 1];
			n === void 0 ? delete r[i] : r[i] = n;
		}(n, e, t));
	}
	recordToggle(e, t) {
		t.currentTarget.open ? this.collapsed.delete(e) : this.collapsed.add(e), this.requestUpdate();
	}
	emitterCollapseKeys(e) {
		return (e.emitters ?? []).map((t, n) => `emitter:${e.id}:${n}`);
	}
	zoneCollapseKeys() {
		return (this.config?.zones ?? []).flatMap((e) => [`zone:${e.id}`, ...this.emitterCollapseKeys(e)]);
	}
	cutoutCollapseKeys(e) {
		return (e.cutouts ?? []).map((t, n) => `cutout:${e.id}:${n}`);
	}
	areaCollapseKeys() {
		return (this.config?.areas ?? []).flatMap((e) => [`area:${e.id}`, ...this.cutoutCollapseKeys(e)]);
	}
	controllerCollapseKeys() {
		return (this.config?.controllers ?? []).map((e) => `controller:${e.id}`);
	}
	sequenceCollapseKeys() {
		return (this.config?.sequences ?? []).map((e) => `sequence:${e.id}`);
	}
	scheduleCollapseKeys() {
		return (this.config?.schedules ?? []).map((e) => `schedule:${e.id}`);
	}
	nodeCollapseKeys() {
		return (this.config?.hydraulics.nodes ?? []).map((e) => `node:${e.id}`);
	}
	edgeCollapseKeys() {
		return (this.config?.hydraulics.edges ?? []).map((e, t) => `edge:${e.from}:${e.to}:${t}`);
	}
	allCollapsed(e) {
		return e.length > 0 && e.every((e) => this.collapsed.has(e));
	}
	toggleAllCollapsed(e) {
		let t = !this.allCollapsed(e);
		for (let n of e) t ? this.collapsed.add(n) : this.collapsed.delete(n);
		this.requestUpdate();
	}
	renderCollapseAllButton(e, t = {}) {
		let n = this.allCollapsed(e), r = n ? "Expand all" : "Collapse all";
		if (t.iconOnly) {
			let i = t.label ? `${r} ${t.label}` : r, a = n ? j`<svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M3 2l5 5 5-5M3 9l5 5 5-5" />
          </svg>` : j`<svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M3 7l5-5 5 5M3 14l5-5 5 5" />
          </svg>`;
			return A`<button
        class="small icon-button"
        ?disabled=${e.length === 0}
        title=${i}
        aria-label=${i}
        @click=${() => this.toggleAllCollapsed(e)}
      >
        ${a}
      </button>`;
		}
		return A`<button
      ?disabled=${e.length === 0}
      @click=${() => this.toggleAllCollapsed(e)}
    >
      ${r}
    </button>`;
	}
	selectTab(e) {
		this.tab = e, e === "preview" && this.config && this.previewSeq && !this.plan && !this.previewLoading && this.runPreview();
	}
	exportConfig() {
		if (!this.config) return;
		let e = new Blob([JSON.stringify(this.config, null, 2)], { type: "application/json" }), t = URL.createObjectURL(e), n = document.createElement("a");
		n.href = t, n.download = "irrigate-config.json", n.click(), URL.revokeObjectURL(t);
	}
	importClick() {
		this.renderRoot.querySelector("#import-input")?.click();
	}
	async importConfig(e) {
		let t = e.target, n = t.files?.[0];
		if (t.value = "", n) try {
			let e = JSON.parse(await n.text());
			if (!e || typeof e != "object") throw Error("File does not contain a JSON object");
			this.mutate((t) => {
				Object.assign(t, {
					version: 1,
					zones: e.zones ?? [],
					areas: e.areas ?? [],
					controllers: e.controllers ?? [],
					sequences: e.sequences ?? [],
					schedules: e.schedules ?? [],
					hydraulics: e.hydraulics ?? {
						nodes: [],
						edges: []
					}
				});
			}), this.ensurePreviewSequence(), this.status = "Imported; review and Save to validate";
		} catch (e) {
			this.error = `Import failed: ${Y(e)}`;
		}
	}
	async runPreview() {
		if (this.config && this.previewSeq && !this.previewLoading) {
			this.previewLoading = !0, this.previewError = null;
			try {
				let e = {
					type: "irrigate/timeline/preview",
					entry_id: this.entryId ?? void 0,
					config: this.config,
					sequence_id: this.previewSeq
				};
				this.previewMode === "scale" ? e.scale = this.previewScale > 0 ? this.previewScale : 1 : e.duration_s = Math.max(0, this.previewDurationMin * 60), this.plan = await this.callWS(e);
			} catch (e) {
				this.plan = null, this.previewError = Y(e);
			} finally {
				this.previewLoading = !1;
			}
		}
	}
	addZone() {
		this.mutate((e) => {
			e.zones.push({
				id: V("zone", e.zones.map((e) => e.id)),
				name: `Zone ${e.zones.length + 1}`,
				entity_id: "",
				allow_manual: !0,
				emitters: []
			});
		});
	}
	removeZone(e) {
		let t = this.config?.zones[e];
		t && window.confirm(`Delete zone "${t.name || t.id}" and remove it from sequences?`) && (this.mutate((n) => {
			let r = t.id;
			n.zones.splice(e, 1);
			let i = [];
			for (let e of n.sequences) {
				let t = si(e.root, r);
				t && (e.root = t, i.push(e));
			}
			n.sequences = i;
			let a = new Set(i.map((e) => e.id));
			n.schedules = n.schedules.filter((e) => a.has(e.sequence_id));
		}), this.ensurePreviewSequence());
	}
	addEmitter(e) {
		this.mutate((t) => {
			let n = t.zones[e];
			n.emitters = n.emitters ?? [], n.emitters.push({
				type: "sector",
				flow_lpm: 2,
				position: [0, 0],
				radius: 3,
				sweep_deg: 360,
				azimuth_deg: 0
			}), delete n.flow_lpm;
		});
	}
	removeEmitter(e, t) {
		this.mutate((n) => {
			let r = n.zones[e];
			r.emitters?.splice(t, 1), delete r.flow_lpm;
		});
	}
	setEmitterType(e, t, n) {
		this.mutate((r) => {
			let i = r.zones[e].emitters?.[t];
			i && (delete i.position, delete i.radius, delete i.sweep_deg, delete i.azimuth_deg, delete i.width, delete i.length, delete i.rotation_deg, n === "sector" ? (i.type = "sector", i.position = [0, 0], i.radius = 3, i.sweep_deg = 360, i.azimuth_deg = 0) : n === "rect" ? (i.type = "rect", i.position = [0, 0], i.width = 2, i.length = 2, i.rotation_deg = 0) : i.type = "drip");
		});
	}
	addArea() {
		this.mutate((e) => {
			e.areas.push({
				id: V("area", e.areas.map((e) => e.id)),
				name: `Area ${e.areas.length + 1}`,
				shape: {
					type: "rect",
					x: 0,
					y: 0,
					width: 5,
					height: 5
				},
				cutouts: []
			});
		});
	}
	removeArea(e) {
		let t = this.config?.areas[e];
		t && window.confirm(`Delete area "${t.name || t.id}"?`) && this.mutate((n) => {
			let r = t.id;
			n.areas.splice(e, 1);
			for (let e of n.zones) for (let t of e.emitters ?? []) t.area_id === r && delete t.area_id;
		});
	}
	setAreaShapeType(e, t) {
		this.mutate((n) => {
			let r = n.areas[e];
			r && (r.shape = nn(t));
		});
	}
	addCutout(e) {
		this.mutate((t) => {
			let n = t.areas[e];
			n && (n.cutouts = n.cutouts ?? [], n.cutouts.push(nn("rect")));
		});
	}
	removeCutout(e, t) {
		this.mutate((n) => {
			n.areas[e]?.cutouts?.splice(t, 1);
		});
	}
	setCutoutShapeType(e, t, n) {
		this.mutate((r) => {
			let i = r.areas[e];
			i?.cutouts?.[t] && (i.cutouts[t] = nn(n));
		});
	}
	createController() {
		this.mutate((e) => {
			e.controllers.push({
				id: V("controller", e.controllers.map((e) => e.id)),
				name: `Controller ${e.controllers.length + 1}`,
				max_parallel_zones: 1,
				preamble_s: 0,
				postamble_s: 0,
				inter_zone_delay_s: 0
			});
		});
	}
	deleteController(e) {
		let t = this.config?.controllers[e];
		t && window.confirm(`Delete controller "${t.name || t.id}"?`) && this.mutate((n) => {
			let r = t.id;
			n.controllers.splice(e, 1);
			for (let e of n.zones) e.controller_id === r && delete e.controller_id;
		});
	}
	addSequence() {
		let e = function(e) {
			if (e.zones.length !== 0) return {
				id: V("sequence", e.sequences.map((e) => e.id)),
				name: `Sequence ${e.sequences.length + 1}`,
				root: {
					kind: "serial",
					steps: [{
						kind: "zone",
						zone_id: e.zones[0].id,
						duration_s: 300
					}]
				}
			};
		}(this.config);
		e && (this.mutate((t) => {
			t.sequences.push(e);
		}), this.previewSeq ||= e.id);
	}
	removeSequence(e) {
		let t = this.config?.sequences[e];
		t && window.confirm(`Delete sequence "${t.name || t.id}" and its schedules?`) && (this.mutate((n) => {
			let r = t.id;
			n.sequences.splice(e, 1), n.schedules = n.schedules.filter((e) => e.sequence_id !== r);
		}), this.ensurePreviewSequence());
	}
	addStep(e, t, n) {
		let r = this.config;
		r && r.zones.length !== 0 && this.mutate((r) => {
			let i = en(r.sequences[e], t);
			if (!i || !Array.isArray(i.steps)) return;
			let a = r.zones[0].id;
			n === "zone" ? i.steps.push({
				kind: "zone",
				zone_id: a,
				duration_s: 300
			}) : i.steps.push({
				kind: "serial",
				steps: [{
					kind: "zone",
					zone_id: a,
					duration_s: 300
				}]
			});
		});
	}
	removeStep(e, t) {
		this.mutate((n) => {
			let r = t.slice(0, -2), i = t[t.length - 1], a = en(n.sequences[e], r);
			!a || !Array.isArray(a.steps) || typeof i != "number" || a.steps.length <= 1 || a.steps.splice(i, 1);
		});
	}
	addSchedule() {
		let e = function(e) {
			if (e.sequences.length !== 0) return {
				id: V("schedule", e.schedules.map((e) => e.id)),
				name: `Schedule ${e.schedules.length + 1}`,
				enabled: !0,
				sequence_id: e.sequences[0].id,
				when: {
					type: "time",
					time: "06:00"
				},
				anchor: "start",
				runtime: { type: "fixed" }
			};
		}(this.config);
		e && this.mutate((t) => {
			t.schedules.push(e);
		});
	}
	removeSchedule(e) {
		window.confirm("Delete this schedule?") && this.mutate((t) => {
			t.schedules.splice(e, 1);
		});
	}
	setScheduleRuntimeType(e, t) {
		this.mutate((n) => {
			let r = n.schedules[e];
			r && (r.runtime = t === "scale" ? {
				type: "scale",
				factor: 1
			} : t === "duration" ? {
				type: "duration",
				duration_s: 600
			} : { type: "fixed" });
		});
	}
	setScheduleWhenType(e, t) {
		this.mutate((n) => {
			let r = n.schedules[e];
			r && (r.when = t === "sun" ? {
				type: "sun",
				event: "sunrise",
				offset_s: 0
			} : {
				type: "time",
				time: "06:00"
			});
		});
	}
	toggleScheduleValue(e, t, n, r) {
		this.mutate((i) => {
			let a = i.schedules[e];
			if (!a) return;
			let o = a[t] ?? r, s = new Set(o);
			s.has(n) ? s.delete(n) : s.add(n), s.size !== 0 && (s.size === r.length ? delete a[t] : a[t] = r.filter((e) => s.has(e)));
		});
	}
	previewSchedule(e) {
		let t = this.config?.schedules[e];
		t && (this.previewSeq = t.sequence_id, this.plan = null, this.previewError = null, this.tab = "preview", this.runPreview());
	}
	addNode() {
		this.mutate((e) => {
			e.hydraulics.nodes.push({
				id: V("node", e.hydraulics.nodes.map((e) => e.id)),
				name: `Node ${e.hydraulics.nodes.length + 1}`,
				kind: e.hydraulics.nodes.length === 0 ? "source" : "manifold"
			});
		});
	}
	removeNode(e) {
		let t = this.config?.hydraulics.nodes[e];
		t && window.confirm(`Delete hydraulic node "${t.name || t.id}" and its connections?`) && this.mutate((n) => {
			let r = t.id;
			n.hydraulics.nodes.splice(e, 1), n.hydraulics.edges = n.hydraulics.edges.filter((e) => e.from !== r && e.to !== r);
			for (let e of n.zones) e.supply_node === r && delete e.supply_node;
			for (let e of n.controllers) e.supply_node === r && delete e.supply_node;
		});
	}
	addEdge() {
		let e = function(e) {
			let { nodes: t } = e.hydraulics;
			if (!(t.length < 2)) return {
				from: t[t.length - 2].id,
				to: t[t.length - 1].id
			};
		}(this.config);
		e && this.mutate((t) => {
			t.hydraulics.edges.push(e);
		});
	}
	removeEdge(e) {
		this.mutate((t) => {
			t.hydraulics.edges.splice(e, 1);
		});
	}
	render() {
		return this.loading ? A`<div class="page"><div class="card empty">Loading Irrigate configuration…</div></div>` : this.config ? A`
      <div class="page">
        ${this.renderTopbar()}
        ${this.renderMessages()}
        <nav class="tabs">
          ${ln.map((e) => A`<button
              class="tab ${this.tab === e.id ? "active" : ""}"
              @click=${() => this.selectTab(e.id)}
            >
              ${e.label}
            </button>`)}
        </nav>
        <main>${this.renderActiveTab()}</main>
      </div>
    ` : A`<div class="page">
        <div class="card empty">
          <p>Could not load the configuration.</p>
          ${this.error ? A`<p class="error-text">${this.error}</p>` : N}
          <button class="primary" @click=${() => this.load()}>Retry</button>
        </div>
      </div>`;
	}
	renderTopbar() {
		return A`<header class="topbar">
      <div class="brand">
        <div class="logo">💧</div>
        <div>
          <h1>Irrigate</h1>
          <div class="muted small">Zone, sequence and hydraulic configurator</div>
        </div>
      </div>
      <div class="spacer"></div>
      <span class="chip ${this.dirty ? "warn" : "ok"}">${this.dirty ? "Unsaved changes" : "Saved"}</span>
      <button @click=${this.exportConfig}>Export JSON</button>
      <button @click=${this.importClick}>Import JSON</button>
      <input
        id="import-input"
        type="file"
        accept="application/json,.json"
        hidden
        @change=${this.importConfig}
      />
      <button @click=${this.reload}>Reload</button>
      <button class="primary" ?disabled=${this.saving || !this.dirty} @click=${this.save}>
        ${this.saving ? "Saving…" : "Save"}
      </button>
    </header>`;
	}
	renderMessages() {
		return A`
      ${this.error ? A`<div class="banner error">
            <div><strong>Error:</strong> ${this.error}</div>
            <button class="small" @click=${() => this.error = null}>Dismiss</button>
          </div>` : N}
      ${this.status ? A`<div class="banner ok">${this.status}</div>` : N}
      ${this.warnings.length > 0 ? A`<div class="banner warn">
            <strong>Advisories</strong>
            <ul>
              ${this.warnings.map((e) => A`<li>${e}</li>`)}
            </ul>
          </div>` : N}
    `;
	}
	renderActiveTab() {
		switch (this.tab) {
			case "zones": return this.renderZones();
			case "areas": return this.renderAreas();
			case "controllers": return this.renderControllers();
			case "sequences": return this.renderSequences();
			case "schedules": return this.renderSchedules();
			case "hydraulics": return this.renderHydraulics();
			case "preview": return this.renderPreview();
		}
	}
	renderZones() {
		let e = this.config;
		return A`
      <div class="section-head">
        <div>
          <h2>Zones</h2>
          <p class="muted">A zone is one physical valve entity and the emitters it supplies.</p>
        </div>
        <div class="row">
          ${this.renderCollapseAllButton(this.zoneCollapseKeys())}
          <button class="primary" @click=${this.addZone}>+ Add zone</button>
        </div>
      </div>
      <div class="split">
        <div>
          ${e.zones.length === 0 ? A`<div class="card empty">No zones yet. Add your first valve zone to get started.</div>` : e.zones.map((e, t) => this.renderZone(e, t))}
        </div>
        <div class="card preview-card">
          <h3>Layout preview</h3>
          <p class="muted small">
            Areas and emitter positions while editing zones. Units are metres.
          </p>
          <div class="svg-wrap layout-wrap">${this.renderLayoutSvg()}</div>
        </div>
      </div>
    `;
	}
	renderZone(e, t) {
		let n = this.config, r = ["zones", t], i = n.controllers.map((e) => ({
			value: e.id,
			label: e.name || e.id
		})), a = n.hydraulics.nodes.map((e) => ({
			value: e.id,
			label: `${e.name || e.id} (${e.kind})`
		})), o = n.areas.map((e) => ({
			value: e.id,
			label: e.name || e.id
		})), s = e.emitters ?? [], c = `zone:${e.id}`, l = function(e, t) {
			let n = [t.entity_id || "No valve entity"], r = t.emitters ?? [];
			r.length > 0 ? (n.push(`${r.length} emitter${r.length === 1 ? "" : "s"}`), n.push(`${W(rn(t), 2)} L/min`)) : t.flow_lpm !== void 0 && n.push(`${W(t.flow_lpm, 2)} L/min`);
			let i = e.controllers.find((e) => e.id === t.controller_id);
			return i && n.push(i.name || i.id), n.join(" · ");
		}(n, e);
		return A`<details
      class="card collapsible"
      ?open=${!this.collapsed.has(c)}
      @toggle=${(e) => this.recordToggle(c, e)}
    >
      <summary class="card-head">
        <div class="card-title">
          <span class="collapse-caret" aria-hidden="true">▸</span>
          <h3>${e.name || e.id}</h3>
          <code class="id-chip">${e.id}</code>
          <span class="collapsed-summary">${l}</span>
        </div>
        <button
          class="danger small"
          @click=${(e) => {
			e.preventDefault(), e.stopPropagation(), this.removeZone(t);
		}}
        >
          Delete
        </button>
      </summary>
      <div class="grid">
        ${$("Name", X(e.name, (e) => this.setField([...r, "name"], e || void 0), { placeholder: "e.g. Back lawn" }))}
        ${$("Valve entity", ci(this.hass, e.entity_id, (e) => this.setField([...r, "entity_id"], e ?? ""), { label: "Valve entity" }), "Entity that opens this valve (switch, valve, etc.).")}
        ${$("Controller", Q(e.controller_id, i, (e) => this.setField([...r, "controller_id"], e || void 0), { placeholder: "None (standalone)" }))}
        ${$("Supply node", Q(e.supply_node, a, (e) => this.setField([...r, "supply_node"], e || void 0), { placeholder: "From controller or default root" }))}
        ${$("Max runtime (min)", ui(e.max_runtime_s, (e) => this.setField([...r, "max_runtime_s"], e), { placeholder: "Unlimited" }), "Safety cap per activation. Blank means unlimited.")}
        <div class="field">
          <span class="label">Manual runs</span>
          ${di(e.allow_manual !== !1, (e) => this.setField([...r, "allow_manual"], e), "Allow manual / ad-hoc runs")}
        </div>
      </div>

      <div class="subsection">
        <div class="sub-head">
          <h4>Emitters</h4>
          <div class="row">
            ${this.renderCollapseAllButton(this.emitterCollapseKeys(e), {
			iconOnly: !0,
			label: "emitters"
		})}
            <button class="small" @click=${() => this.addEmitter(t)}>+ Add emitter</button>
          </div>
        </div>
        ${s.length === 0 ? A`<div class="grid">
              ${$("Design flow (L/min)", Z(e.flow_lpm, (e) => this.setField([...r, "flow_lpm"], e), { placeholder: "Optional" }), "Total zone flow, or add emitters below to derive it.")}
            </div>` : A`<div class="row wrap">
              <span class="muted small">Design flow from emitters:</span>
              <strong>${W(rn(e), 2)} L/min</strong>
              <span class="muted small">(${s.length} emitter${s.length === 1 ? "" : "s"})</span>
            </div>`}
        ${s.map((e, n) => this.renderEmitter(e, t, n, o))}
      </div>
    </details>`;
	}
	renderEmitter(e, t, n, r) {
		let i = this.config, a = i.zones[t], o = [
			"zones",
			t,
			"emitters",
			n
		], s = `emitter:${a.id}:${n}`, c = function(e, t) {
			let n = [], r = t.position ? ` @ (${W(t.position[0], 2)}, ${W(t.position[1], 2)})` : "";
			if (t.type === "sector") {
				let e = t.sweep_deg ?? 360, i = t.azimuth_deg ?? 0, a = e >= 359.999 ? `R ${W(t.radius ?? 1, 2)} m` : `${W(e, 1)}° @ ${W(i, 1)}° · R ${W(t.radius ?? 1, 2)} m`;
				n.push(`${a}${r}`);
			} else if (t.type === "rect") {
				let e = t.rotation_deg ?? 0, i = e ? `, ${W(e, 1)}°` : "";
				n.push(`${W(t.width ?? 1, 2)} × ${W(t.length ?? 1, 2)} m${r}${i}`);
			}
			if (n.push(`${W(t.flow_lpm, 2)} L/min`), t.area_id) {
				let r = e.areas.find((e) => e.id === t.area_id);
				n.push(r?.name || t.area_id);
			}
			return n.join(" · ");
		}(i, e), l = (t, n) => {
			let r = [e.position?.[0] ?? 0, e.position?.[1] ?? 0];
			r[t] = n ?? 0, this.setField([...o, "position"], r);
		};
		return A`<details
      class="subcard collapsible"
      ?open=${!this.collapsed.has(s)}
      @toggle=${(e) => this.recordToggle(s, e)}
    >
      <summary class="subcard-head">
        <div class="card-title">
          <span class="collapse-caret" aria-hidden="true">▸</span>
          <strong>Emitter ${n + 1}</strong>
          <span class="collapsed-summary">
            ${e.type === "rect" ? j`<svg
      class="summary-icon"
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <rect x="2.5" y="4" width="11" height="8" rx="1" />
    </svg>` : e.type === "sector" ? (e.sweep_deg ?? 360) < 359.999 ? j`<svg
        class="summary-icon"
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M4 8L11.79 3.5A9 9 0 0 1 11.79 12.5Z" />
      </svg>` : j`<svg
      class="summary-icon"
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="5.5" />
    </svg>` : j`<svg
    class="summary-icon"
    width="14"
    height="14"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M8 2.5c2 2.4 3.5 4.1 3.5 6.1a3.5 3.5 0 0 1-7 0c0-2 1.5-3.7 3.5-6.1z" />
  </svg>`}<span>${c}</span>
          </span>
        </div>
        <button
          class="danger small"
          @click=${(e) => {
			e.preventDefault(), e.stopPropagation(), this.removeEmitter(t, n);
		}}
        >
          Remove
        </button>
      </summary>
      <div class="grid">
        ${$("Type", Q(e.type, [
			{
				value: "sector",
				label: "Sector / spray head"
			},
			{
				value: "rect",
				label: "Rectangular throw"
			},
			{
				value: "drip",
				label: "Drip (no throw geometry)"
			}
		], (e) => this.setEmitterType(t, n, e)))}
        ${$("Flow (L/min)", Z(e.flow_lpm, (e) => this.setField([...o, "flow_lpm"], e ?? 0), { min: 0 }))}
        ${$("Target area", Q(e.area_id, r, (e) => this.setField([...o, "area_id"], e || void 0), { placeholder: "Unassigned" }))}
        ${e.type === "drip" ? N : $("Position X (m)", Z(e.position?.[0], (e) => l(0, e)))}
        ${e.type === "drip" ? N : $("Position Y (m)", Z(e.position?.[1], (e) => l(1, e)))}
        ${e.type === "sector" ? $("Radius (m)", Z(e.radius, (e) => this.setField([...o, "radius"], e ?? 1), { min: 0 })) : N}
        ${e.type === "sector" ? $("Sweep (°)", Z(e.sweep_deg ?? 360, (e) => this.setField([...o, "sweep_deg"], e ?? 360), {
			min: 0,
			max: 360
		})) : N}
        ${e.type === "sector" ? $("Azimuth (°)", Z(e.azimuth_deg ?? 0, (e) => this.setField([...o, "azimuth_deg"], e ?? 0)), "0 = north, increasing clockwise.") : N}
        ${e.type === "rect" ? $("Width (m)", Z(e.width, (e) => this.setField([...o, "width"], e ?? 1), { min: 0 })) : N}
        ${e.type === "rect" ? $("Length (m)", Z(e.length, (e) => this.setField([...o, "length"], e ?? 1), { min: 0 })) : N}
        ${e.type === "rect" ? $("Rotation (°)", Z(e.rotation_deg ?? 0, (e) => this.setField([...o, "rotation_deg"], e ?? 0))) : N}
      </div>
    </details>`;
	}
	renderAreas() {
		let e = this.config;
		return A`
      <div class="section-head">
        <div>
          <h2>Areas & layout</h2>
          <p class="muted">
            Define watered areas in metres and place emitters to preview coverage and precipitation rates.
          </p>
        </div>
        <div class="row">
          ${this.renderCollapseAllButton(this.areaCollapseKeys())}
          <button class="primary" @click=${this.addArea}>+ Add area</button>
        </div>
      </div>
      <div class="split">
        <div>
          ${e.areas.length === 0 ? A`<div class="card empty">No areas yet. Areas are optional but unlock mm/h and ET calculations.</div>` : e.areas.map((e, t) => this.renderArea(e, t))}
        </div>
        <div class="card preview-card">
          <h3>Layout preview</h3>
          <p class="muted small">Read-only schematic of areas and emitters. Units are metres.</p>
          <div class="svg-wrap layout-wrap">${this.renderLayoutSvg()}</div>
        </div>
      </div>
    `;
	}
	renderArea(e, t) {
		let n = ["areas", t], r = e.shape, i = e.cutouts ?? [], a = `area:${e.id}`, o = i.length > 0 ? ` · ${i.length} cutout${i.length === 1 ? "" : "s"}` : "", s = `${ir(r)}${o}`;
		return A`<details
      class="card collapsible"
      ?open=${!this.collapsed.has(a)}
      @toggle=${(e) => this.recordToggle(a, e)}
    >
      <summary class="card-head">
        <div class="card-title">
          <span class="collapse-caret" aria-hidden="true">▸</span>
          <h3>${e.name || e.id}</h3>
          <code class="id-chip">${e.id}</code>
          <span class="chip">${W(function(e) {
			let t = (e.cutouts ?? []).reduce((e, t) => e + tn(t), 0);
			return Math.max(0, tn(e.shape) - t);
		}(e), 1)} m²</span>
          <span class="collapsed-summary">${ar(r)}<span>${s}</span></span>
        </div>
        <button
          class="danger small"
          @click=${(e) => {
			e.preventDefault(), e.stopPropagation(), this.removeArea(t);
		}}
        >
          Delete
        </button>
      </summary>
      <div class="area-fields">
        <div class="field-row">
          ${$("Name", X(e.name, (e) => this.setField([...n, "name"], e || void 0), { placeholder: "e.g. Back lawn" }))}
          ${$("Target (mm/day)", Z(e.target_mm_per_day, (e) => this.setField([...n, "target_mm_per_day"], e), {
			min: 0,
			placeholder: "Optional"
		}), "Used later for ET-driven runtime targets.")}
        </div>
        <div class="field-row">
          ${$("Shape", Q(r.type, [
			{
				value: "rect",
				label: "Rectangle"
			},
			{
				value: "circle",
				label: "Circle / sector"
			},
			{
				value: "polygon",
				label: "Polygon"
			}
		], (e) => this.setAreaShapeType(t, e)))}
          ${$("Colour", A`<div class="color-field">
              ${function(e, t) {
			return A`<input
    type="color"
    .value=${e}
    @change=${(e) => t(e.target.value)}
  />`;
		}(rr(e, t), (e) => this.setField([...n, "color"], e))}
              ${e.color ? A`<button class="small" @click=${() => this.setField([...n, "color"], void 0)}>
                    Auto
                  </button>` : N}
            </div>`, "Used for the layout preview.")}
        </div>
        ${this.renderShapeParams(r, [...n, "shape"])}
      </div>
      <div class="subsection">
        <div class="sub-head">
          <h4>Cutouts</h4>
          <div class="row">
            ${this.renderCollapseAllButton(this.cutoutCollapseKeys(e), {
			iconOnly: !0,
			label: "cutouts"
		})}
            <button class="small" @click=${() => this.addCutout(t)}>+ Add cutout</button>
          </div>
        </div>
        ${i.length === 0 ? A`<p class="muted small">
              Optional exclusion subshapes subtracted from the area, such as paths, sheds or beds.
            </p>` : i.map((e, n) => this.renderCutout(t, n, e))}
      </div>
    </details>`;
	}
	renderCutout(e, t, n) {
		let r = [
			"areas",
			e,
			"cutouts",
			t
		], i = `cutout:${this.config?.areas[e]?.id ?? e}:${t}`, a = ir(n);
		return A`<details
      class="subcard collapsible"
      ?open=${!this.collapsed.has(i)}
      @toggle=${(e) => this.recordToggle(i, e)}
    >
      <summary class="subcard-head">
        <div class="card-title">
          <span class="collapse-caret" aria-hidden="true">▸</span>
          <strong>Cutout ${t + 1}</strong>
          <span class="collapsed-summary">${ar(n)}<span>${a}</span></span>
        </div>
        <button
          class="danger small"
          @click=${(n) => {
			n.preventDefault(), n.stopPropagation(), this.removeCutout(e, t);
		}}
        >
          Remove
        </button>
      </summary>
      <div class="area-fields">
        <div class="field-row single">
          ${$("Shape", Q(n.type, [
			{
				value: "rect",
				label: "Rectangle"
			},
			{
				value: "circle",
				label: "Circle / sector"
			},
			{
				value: "polygon",
				label: "Polygon"
			}
		], (n) => this.setCutoutShapeType(e, t, n)))}
        </div>
        ${this.renderShapeParams(n, r)}
      </div>
    </details>`;
	}
	renderShapeParams(e, t) {
		let n = (e, n) => this.setField([...t, e], n);
		return e.type === "rect" ? A`
        <div class="field-row">
          ${$("X (m)", Z(e.x, (e) => n("x", e ?? 0)))}
          ${$("Y (m)", Z(e.y, (e) => n("y", e ?? 0)))}
        </div>
        <div class="field-row">
          ${$("Width (m)", Z(e.width, (e) => n("width", e ?? 1), { min: 0 }))}
          ${$("Height (m)", Z(e.height, (e) => n("height", e ?? 1), { min: 0 }))}
        </div>
        <div class="field-row">
          ${$("Rotation (°)", Z(e.rotation_deg ?? 0, (e) => n("rotation_deg", e ?? 0), {
			min: -360,
			max: 720
		}), "Rotates around the rectangle centre, clockwise.")}
        </div>
      ` : e.type === "circle" ? A`
        <div class="field-row">
          ${$("X (m)", Z(e.x, (e) => n("x", e ?? 0)))}
          ${$("Y (m)", Z(e.y, (e) => n("y", e ?? 0)))}
        </div>
        <div class="field-row">
          ${$("Radius (m)", Z(e.radius, (e) => n("radius", e ?? 1), { min: 0 }))}
          ${$("Sweep (°)", Z(e.sweep_deg ?? 360, (e) => n("sweep_deg", e ?? 360), {
			min: 0,
			max: 360
		}))}
        </div>
        <div class="field-row">
          ${$("Azimuth (°)", Z(e.azimuth_deg ?? 0, (e) => n("azimuth_deg", e ?? 0), {
			min: -360,
			max: 720
		}), "0° = north, increasing clockwise. 360° sweep is a full circle.")}
        </div>
      ` : A`<label class="field">
      <span class="label">Polygon points (one x, y pair per line, metres)</span>
      <textarea
        rows="5"
        .value=${e.points.map(([e, t]) => `${e}, ${t}`).join("\n")}
        @change=${(e) => n("points", function(e) {
			let t = [];
			for (let n of e.split(/\n|;/)) {
				let e = n.trim();
				if (!e) continue;
				let r = e.split(/[,\s]+/).filter(Boolean);
				if (r.length !== 2) continue;
				let i = Number(r[0]), a = Number(r[1]);
				Number.isFinite(i) && Number.isFinite(a) && t.push([i, a]);
			}
			return t;
		}(e.target.value))}
      ></textarea>
    </label>`;
	}
	layoutBounds(e) {
		let t = null;
		for (let n of e.areas) t = on(t, an(n.shape));
		for (let n of e.zones) for (let e of n.emitters ?? []) {
			if (!e.position) continue;
			let [n, r] = e.position, i = .5;
			e.type === "sector" ? i = e.radius ?? 1 : e.type === "rect" && (i = Math.max((e.width ?? 1) / 2, (e.length ?? 1) / 2)), t = on(t, {
				minX: n - i,
				minY: r - i,
				maxX: n + i,
				maxY: r + i
			});
		}
		return t ?? {
			minX: 0,
			minY: 0,
			maxX: 10,
			maxY: 10
		};
	}
	renderLayoutSvg() {
		let e = this.config, t = this.layoutBounds(e), n = Math.max(t.maxX - t.minX, 1), r = Math.max(t.maxY - t.minY, 1), i = function(e, t) {
			return {
				minX: e.minX - t,
				minY: e.minY - t,
				maxX: e.maxX + t,
				maxY: e.maxY + t
			};
		}(t, Math.max(n, r) * .08 + .5), a = i.maxX - i.minX, o = i.maxY - i.minY, s = `${i.minX} ${i.minY} ${a} ${o}`, c = new Map(e.areas.map((e, t) => [e.id, rr(e, t)]));
		return A`<svg viewBox=${s} preserveAspectRatio="xMidYMid meet" class="layout-svg">
      <defs>
        <pattern id="grid" width="1" height="1" patternUnits="userSpaceOnUse">
          <path d="M 1 0 L 0 0 0 1" fill="none" stroke="#9e9e9e" stroke-width="0.02" opacity="0.35" />
        </pattern>
        ${e.areas.map((e, t) => {
			let n = e.cutouts ?? [];
			return n.length === 0 ? N : j`<mask
            id=${`area-cutout-mask-${t}`}
            maskUnits="userSpaceOnUse"
            x=${i.minX}
            y=${i.minY}
            width=${a}
            height=${o}
          >
            ${this.renderShapeSvg(e.shape, "fill:#fff;stroke:none")}
            ${n.map((e) => this.renderShapeSvg(e, "fill:#000;stroke:none"))}
          </mask>`;
		})}
      </defs>
      <rect
        x=${i.minX}
        y=${i.minY}
        width=${a}
        height=${o}
        fill="url(#grid)"
      />
      ${e.areas.map((e, t) => this.renderAreaSvg(e, c.get(e.id) ?? nr[0], t))}
      ${e.zones.map((e) => (e.emitters ?? []).map((t) => this.renderEmitterSvg(t, e.name || e.id)))}
    </svg>`;
	}
	renderShapeSvg(e, t, n) {
		let r = n === void 0 ? N : j`<title>${n}</title>`;
		if (e.type === "rect") {
			let n = e.rotation_deg ?? 0, i = n ? `rotate(${n} ${e.x + e.width / 2} ${e.y + e.height / 2})` : N;
			return j`<rect
        x=${e.x}
        y=${e.y}
        width=${e.width}
        height=${e.height}
        transform=${i}
        style=${t}
      >
        ${r}
      </rect>`;
		}
		if (e.type === "circle") {
			let n = e.sweep_deg ?? 360;
			return n >= 359.999 ? j`<circle cx=${e.x} cy=${e.y} r=${e.radius} style=${t}>
          ${r}
        </circle>` : j`<path
        d=${sn(e.x, e.y, e.radius, n, e.azimuth_deg ?? 0)}
        style=${t}
      >
        ${r}
      </path>`;
		}
		return j`<polygon points=${e.points.map(([e, t]) => `${e},${t}`).join(" ")} style=${t}>
      ${r}
    </polygon>`;
	}
	renderAreaSvg(e, t, n) {
		let r = e.name || e.id, i = e.cutouts ?? [], a = `fill:${t};fill-opacity:0.22;stroke:${t};stroke-width:0.05;vector-effect:non-scaling-stroke`, o = `fill:none;stroke:${t};stroke-width:1.2;stroke-dasharray:4 3;vector-effect:non-scaling-stroke`, s = this.renderShapeSvg(e.shape, a, r);
		return j`<g>
      ${i.length > 0 ? j`<g mask="url(#${`area-cutout-mask-${n}`})">${s}</g>` : s}
      ${i.map((e, t) => this.renderShapeSvg(e, o, `${r} · cutout ${t + 1}`))}
    </g>`;
	}
	renderEmitterSvg(e, t) {
		if (e.type === "drip" || !e.position) return N;
		let [n, r] = e.position, i = `${t} · ${e.type} · ${W(e.flow_lpm, 2)} L/min`, a = "fill:#1565c0;fill-opacity:0.28;stroke:#0d47a1;stroke-width:0.035;vector-effect:non-scaling-stroke";
		if (e.type === "sector") return j`<path
        d=${sn(n, r, e.radius ?? 1, e.sweep_deg ?? 360, e.azimuth_deg ?? 0)}
        style=${a}
      >
        <title>${i}</title>
      </path>`;
		let o = e.width ?? 1, s = e.length ?? 1;
		return j`<rect
      x=${n - o / 2}
      y=${r - s / 2}
      width=${o}
      height=${s}
      transform="rotate(${e.rotation_deg ?? 0} ${n} ${r})"
      style=${a}
    >
      <title>${i}</title>
    </rect>`;
	}
	renderControllers() {
		let e = this.config;
		return A`
      <div class="section-head">
        <div>
          <h2>Controllers</h2>
          <p class="muted">
            Optional hardware groups: master valve, concurrency limits and valve switching delays.
          </p>
        </div>
        <div class="row">
          ${this.renderCollapseAllButton(this.controllerCollapseKeys())}
          <button class="primary" @click=${this.createController}>+ Add controller</button>
        </div>
      </div>
      ${e.controllers.length === 0 ? A`<div class="card empty">Zones can run without a controller. Add one to model shared hardware limits.</div>` : e.controllers.map((e, t) => this.renderController(e, t))}
    `;
	}
	renderController(e, t) {
		let n = this.config, r = ["controllers", t], i = n.hydraulics.nodes.map((e) => ({
			value: e.id,
			label: `${e.name || e.id} (${e.kind})`
		})), a = `controller:${e.id}`, o = function(e, t) {
			let n = [];
			if (t.master_valve && n.push(`Master ${t.master_valve}`), t.max_parallel_zones !== void 0 && n.push(`Max ${t.max_parallel_zones} parallel`), t.supply_node) {
				let r = e.hydraulics.nodes.find((e) => e.id === t.supply_node);
				n.push(`Supply ${r?.name || t.supply_node}`);
			}
			return n.length > 0 ? n.join(" · ") : "No limits configured";
		}(n, e);
		return A`<details
      class="card collapsible"
      ?open=${!this.collapsed.has(a)}
      @toggle=${(e) => this.recordToggle(a, e)}
    >
      <summary class="card-head">
        <div class="card-title">
          <span class="collapse-caret" aria-hidden="true">▸</span>
          <h3>${e.name || e.id}</h3>
          <code class="id-chip">${e.id}</code>
          <span class="collapsed-summary">${o}</span>
        </div>
        <button
          class="danger small"
          @click=${(e) => {
			e.preventDefault(), e.stopPropagation(), this.deleteController(t);
		}}
        >
          Delete
        </button>
      </summary>
      <div class="grid">
        ${$("Name", X(e.name, (e) => this.setField([...r, "name"], e || void 0), { placeholder: "e.g. Back garden manifold" }))}
        ${$("Master valve / pump entity", ci(this.hass, e.master_valve, (e) => this.setField([...r, "master_valve"], e), { label: "Master valve or pump entity" }), "Optional shared valve or pump switch opened before zones.")}
        ${$("Supply node", Q(e.supply_node, i, (e) => this.setField([...r, "supply_node"], e || void 0), { placeholder: "Default hydraulic root" }))}
        ${$("Max parallel zones", Z(e.max_parallel_zones, (e) => this.setField([...r, "max_parallel_zones"], e), {
			min: 1,
			step: 1,
			placeholder: "Unlimited"
		}))}
        ${$("Preamble (s)", Z(e.preamble_s, (e) => this.setField([...r, "preamble_s"], e ?? 0), { min: 0 }), "Delay between opening the master valve and the first zone.")}
        ${$("Postamble (s)", Z(e.postamble_s, (e) => this.setField([...r, "postamble_s"], e ?? 0), { min: 0 }), "Delay before closing the master valve after the last zone.")}
        ${$("Inter-zone delay (s)", Z(e.inter_zone_delay_s, (e) => this.setField([...r, "inter_zone_delay_s"], e ?? 0), { min: 0 }))}
      </div>
    </details>`;
	}
	renderSequences() {
		let e = this.config;
		return A`
      <div class="section-head">
        <div>
          <h2>Sequences</h2>
          <p class="muted">
            Reusable run trees. Serial groups run one step after another; parallel groups start together.
          </p>
        </div>
        <div class="row">
          ${this.renderCollapseAllButton(this.sequenceCollapseKeys())}
          <button class="primary" ?disabled=${e.zones.length === 0} @click=${this.addSequence}>
            + Add sequence
          </button>
        </div>
      </div>
      ${e.zones.length === 0 ? A`<div class="card empty">Add at least one zone before creating sequences.</div>` : e.sequences.length === 0 ? A`<div class="card empty">No sequences yet. Create one to schedule or preview a run.</div>` : e.sequences.map((e, t) => this.renderSequence(e, t))}
    `;
	}
	renderSequence(e, t) {
		let n = H(e.root), r = `sequence:${e.id}`, i = function(e) {
			let t = [], n = (e) => {
				e.kind === "zone" ? t.push(e.zone_id) : e.steps.forEach(n);
			};
			return n(e.root), `${e.root.kind === "zone" ? "Single zone" : e.root.kind === "serial" ? "Serial" : "Parallel"} · ${t.length} zone step${t.length === 1 ? "" : "s"}`;
		}(e);
		return A`<details
      class="card collapsible"
      ?open=${!this.collapsed.has(r)}
      @toggle=${(e) => this.recordToggle(r, e)}
    >
      <summary class="card-head">
        <div class="card-title">
          <span class="collapse-caret" aria-hidden="true">▸</span>
          <h3>${e.name || e.id}</h3>
          <code class="id-chip">${e.id}</code>
          <span class="chip">Total ${U(n)}</span>
          <span class="collapsed-summary">${i}</span>
        </div>
        <div class="row">
          <button
            class="small"
            @click=${(e) => {
			e.preventDefault(), e.stopPropagation(), this.previewSequence(t);
		}}
          >
            Preview
          </button>
          <button
            class="danger small"
            @click=${(e) => {
			e.preventDefault(), e.stopPropagation(), this.removeSequence(t);
		}}
          >
            Delete
          </button>
        </div>
      </summary>
      <div class="grid">
        ${$("Name", X(e.name, (e) => this.setField([
			"sequences",
			t,
			"name"
		], e || void 0), { placeholder: "e.g. Morning deep watering" }))}
      </div>
      <div class="subsection">
        <h4>Run tree</h4>
        ${this.renderStep(t, e, ["root"], !0, !1)}
      </div>
    </details>`;
	}
	previewSequence(e) {
		let t = this.config?.sequences[e];
		t && (this.previewSeq = t.id, this.plan = null, this.previewError = null, this.tab = "preview", this.runPreview());
	}
	renderStep(e, t, n, r, i) {
		let a = this.config, o = en(t, n);
		if (!o) return A`<div class="step-leaf muted">Missing step</div>`;
		if (o.kind !== "serial" && o.kind !== "parallel") {
			let t = a.zones.map((e) => ({
				value: e.id,
				label: `${e.name || e.id} (${e.id})`
			})), r = [
				"sequences",
				e,
				...n
			];
			return A`<div class="step-leaf">
        <span class="step-badge">Valve</span>
        <div class="step-leaf-main">
          ${Q(o.zone_id, t, (e) => this.setField([...r, "zone_id"], e))}
          <label class="inline-field">
            <span>Duration (min)</span>
            ${ui(o.duration_s, (e) => this.setField([...r, "duration_s"], e ?? 0), { min: 0 })}
          </label>
        </div>
        ${i ? A`<button class="danger small icon-button" title="Remove step" @click=${() => this.removeStep(e, n)}>
              ×
            </button>` : N}
      </div>`;
		}
		let s = [
			"sequences",
			e,
			...n
		];
		return A`<div class="step-group ${o.kind}">
      <div class="step-group-head">
        <span class="step-badge ${o.kind}">${o.kind === "serial" ? "Serial" : "Parallel"}</span>
        ${Q(o.kind, [{
			value: "serial",
			label: "Serial — one after another"
		}, {
			value: "parallel",
			label: "Parallel — at the same time"
		}], (e) => this.setField([...s, "kind"], e))}
        <span class="chip">${U(H(o))}</span>
        <div class="spacer"></div>
        ${i ? A`<button class="danger small" @click=${() => this.removeStep(e, n)}>
              Remove group
            </button>` : N}
      </div>
      <div class="step-list">
        ${o.steps.map((r, i) => this.renderStep(e, t, [
			...n,
			"steps",
			i
		], !1, o.steps.length > 1))}
      </div>
      <div class="row">
        <button
          class="small"
          ?disabled=${a.zones.length === 0}
          @click=${() => this.addStep(e, n, "zone")}
        >
          + Zone step
        </button>
        <button
          class="small"
          ?disabled=${a.zones.length === 0}
          @click=${() => this.addStep(e, n, "group")}
        >
          + Nested group
        </button>
      </div>
    </div>`;
	}
	renderSchedules() {
		let e = this.config;
		return A`
      <div class="section-head">
        <div>
          <h2>Schedules</h2>
          <p class="muted">
            Trigger a sequence by time or sun event, with month/weekday filters and a runtime policy.
          </p>
        </div>
        <div class="row">
          ${this.renderCollapseAllButton(this.scheduleCollapseKeys())}
          <button class="primary" ?disabled=${e.sequences.length === 0} @click=${this.addSchedule}>
            + Add schedule
          </button>
        </div>
      </div>
      ${e.sequences.length === 0 ? A`<div class="card empty">Create a sequence before adding schedules.</div>` : e.schedules.length === 0 ? A`<div class="card empty">No schedules yet.</div>` : e.schedules.map((e, t) => this.renderSchedule(e, t))}
    `;
	}
	renderSchedule(e, t) {
		let n = this.config, r = ["schedules", t], i = e.when ?? {
			type: "time",
			time: "06:00"
		}, a = e.runtime ?? { type: "fixed" }, o = n.sequences.map((e) => ({
			value: e.id,
			label: `${e.name || e.id} (${e.id})`
		})), s = `schedule:${e.id}`, c = function(e, t) {
			let n = t.when ?? {
				type: "time",
				time: "06:00"
			}, r = [n.type === "time" ? n.time : `${n.event === "sunrise" ? "Sunrise" : "Sunset"}${n.offset_s ? ` ${n.offset_s > 0 ? "+" : ""}${W(n.offset_s, 0)}s` : ""}`, e.sequences.find((e) => e.id === t.sequence_id)?.name || t.sequence_id];
			t.anchor === "finish" && r.push("finish anchor");
			let i = t.runtime ?? { type: "fixed" };
			return i.type === "scale" ? r.push(`×${W(i.factor ?? 1, 2)}`) : i.type === "duration" && r.push(U(i.duration_s)), r.join(" · ");
		}(n, e);
		return A`<details
      class="card collapsible"
      ?open=${!this.collapsed.has(s)}
      @toggle=${(e) => this.recordToggle(s, e)}
    >
      <summary class="card-head">
        <div class="card-title">
          <span class="collapse-caret" aria-hidden="true">▸</span>
          <h3>${e.name || e.id}</h3>
          <code class="id-chip">${e.id}</code>
          <span class="chip ${e.enabled === !1 ? "warn" : "ok"}">
            ${e.enabled === !1 ? "Disabled" : "Enabled"}
          </span>
          <span class="collapsed-summary">${c}</span>
        </div>
        <div class="row">
          <button
            class="small"
            ?disabled=${!n.sequences.some((t) => t.id === e.sequence_id)}
            @click=${(e) => {
			e.preventDefault(), e.stopPropagation(), this.previewSchedule(t);
		}}
          >
            Preview
          </button>
          <button
            class="danger small"
            @click=${(e) => {
			e.preventDefault(), e.stopPropagation(), this.removeSchedule(t);
		}}
          >
            Delete
          </button>
        </div>
      </summary>

      <div class="grid">
        ${$("Name", X(e.name, (e) => this.setField([...r, "name"], e || void 0), { placeholder: "e.g. Summer mornings" }))}
        ${$("Sequence", Q(e.sequence_id, o, (e) => this.setField([...r, "sequence_id"], e)))}
        <div class="field">
          <span class="label">State</span>
          ${di(e.enabled !== !1, (e) => this.setField([...r, "enabled"], e), "Enabled")}
        </div>
        <div class="field">
          <span class="label">Anchor</span>
          ${Q(e.anchor ?? "start", [{
			value: "start",
			label: "Trigger when the run starts"
		}, {
			value: "finish",
			label: "Trigger so the run finishes then"
		}], (e) => this.setField([...r, "anchor"], e))}
        </div>
      </div>

      <div class="subsection">
        <h4>When</h4>
        <div class="grid">
          ${$("Trigger type", Q(i.type, [{
			value: "time",
			label: "Clock time"
		}, {
			value: "sun",
			label: "Sun event"
		}], (e) => this.setScheduleWhenType(t, e)))}
          ${i.type === "time" ? $("Time (local)", function(e, t) {
			return A`<input
    type="time"
    .value=${e ?? "06:00"}
    @change=${(e) => t(e.target.value || "06:00")}
  />`;
		}(i.time, (e) => this.setField([...r, "when"], {
			type: "time",
			time: e
		}))) : A`
                ${$("Sun event", Q(i.event, [{
			value: "sunrise",
			label: "Sunrise"
		}, {
			value: "sunset",
			label: "Sunset"
		}], (e) => this.setField([...r, "when"], {
			type: "sun",
			event: e,
			offset_s: i.offset_s ?? 0
		})))}
                ${$("Offset (s)", Z(i.offset_s ?? 0, (e) => this.setField([...r, "when"], {
			type: "sun",
			event: i.event,
			offset_s: e ?? 0
		})), "Negative = before the sun event.")}
              `}
        </div>

        <div class="grid">
          <div class="field">
            <span class="label">Months ${e.months === void 0 ? "(all year)" : ""}</span>
            <div class="check-grid">
              ${un.map((n, r) => {
			let i = r + 1;
			return A`<label class="check compact">
                  <input
                    type="checkbox"
                    .checked=${e.months === void 0 || e.months.includes(i)}
                    @change=${() => this.toggleScheduleValue(t, "months", i, er)}
                  />
                  <span>${n}</span>
                </label>`;
		})}
            </div>
          </div>
          <div class="field">
            <span class="label">Weekdays ${e.weekdays === void 0 ? "(every day)" : ""}</span>
            <div class="check-grid">
              ${dn.map((n, r) => A`<label class="check compact">
                  <input
                    type="checkbox"
                    .checked=${e.weekdays === void 0 || e.weekdays.includes(r)}
                    @change=${() => this.toggleScheduleValue(t, "weekdays", r, tr)}
                  />
                  <span>${n}</span>
                </label>`)}
            </div>
          </div>
        </div>
      </div>

      <div class="subsection">
        <h4>Runtime policy</h4>
        <div class="grid">
          ${$("Policy", Q(a.type, [
			{
				value: "fixed",
				label: "Fixed sequence durations"
			},
			{
				value: "scale",
				label: "Scale all durations by factor"
			},
			{
				value: "duration",
				label: "Fit sequence into total duration"
			}
		], (e) => this.setScheduleRuntimeType(t, e)))}
          ${a.type === "scale" ? $("Factor", Z(a.factor ?? 1, (e) => this.setField([...r, "runtime"], {
			type: "scale",
			factor: e ?? 1
		}), { min: .001 })) : N}
          ${a.type === "duration" ? $("Total duration (min)", ui(a.duration_s, (e) => this.setField([...r, "runtime"], {
			type: "duration",
			duration_s: e ?? 0
		}), { placeholder: "e.g. 20" })) : N}
        </div>
      </div>
    </details>`;
	}
	renderHydraulics() {
		let e = this.config, { nodes: t, edges: n } = e.hydraulics;
		return A`
      <div class="section-head">
        <div>
          <h2>Hydraulics</h2>
          <p class="muted">
            Optional flow network: water source → pump → pipes/manifolds → zones. Flow budgets are checked
            against sequences in the timeline preview.
          </p>
        </div>
        <div class="row">
          ${this.renderCollapseAllButton(this.nodeCollapseKeys())}
          <button class="primary" @click=${this.addNode}>+ Add node</button>
          <button ?disabled=${t.length < 2} @click=${this.addEdge}>+ Add connection</button>
        </div>
      </div>

      ${t.length === 0 ? A`<div class="card empty">
            No hydraulic nodes yet. Add a water source (mains, rainwater tank or reservoir), and optionally a
            pump or manifold, to model supply limits.
          </div>` : A`<div class="card">
            <h3>Network schematic</h3>
            <p class="muted small">
              Branches are grouped under their parent node and flow left to right. Connection labels show
              configured max flow in L/min.
            </p>
            <div class="hydraulic-legend">
              ${ur.map((e) => A`<span class="hydraulic-legend-item">
                  <span
                    class="hydraulic-legend-icon"
                    style="background:${cr[e] ?? "#607d8b"}"
                  >
                    <svg
                      class="hydraulic-icon"
                      viewBox="0 0 16 16"
                      width="13"
                      height="13"
                      aria-hidden="true"
                    >
                      ${ii(e)}
                    </svg>
                  </span>
                  ${K[e] ?? e}
                </span>`)}
            </div>
            <div class="svg-wrap">${this.renderHydraulicSvg(e)}</div>
          </div>`}

      ${t.map((e, t) => this.renderNode(e, t))}

      <div class="section-head compact">
        <div>
          <h2>Connections</h2>
          <p class="muted">
            Edges carry water from one node to another. Multiple incoming edges can merge feeds, but the
            network must stay acyclic.
          </p>
        </div>
        <div class="row">${this.renderCollapseAllButton(this.edgeCollapseKeys())}</div>
      </div>
      ${n.length === 0 ? A`<div class="card empty">No connections yet. Add nodes and connect them to form a tree.</div>` : n.map((e, t) => this.renderEdge(e, t))}
    `;
	}
	renderNode(e, t) {
		let n = [
			"hydraulics",
			"nodes",
			t
		], r = `node:${e.id}`, i = or(e);
		return A`<details
      class="card collapsible"
      ?open=${!this.collapsed.has(r)}
      @toggle=${(e) => this.recordToggle(r, e)}
    >
      <summary class="card-head">
        <div class="card-title">
          <span class="collapse-caret" aria-hidden="true">▸</span>
          <h3>${e.name || e.id}</h3>
          <code class="id-chip">${e.id}</code>
          <span class="kind-badge" style="background:${cr[e.kind] ?? "#607d8b"}">
            <svg
              class="hydraulic-icon"
              viewBox="0 0 16 16"
              width="13"
              height="13"
              aria-hidden="true"
            >
              ${ii(e.kind)}
            </svg>
            ${K[e.kind] ?? e.kind}
          </span>
          <span class="collapsed-summary">${i}</span>
        </div>
        <button
          class="danger small"
          @click=${(e) => {
			e.preventDefault(), e.stopPropagation(), this.removeNode(t);
		}}
        >
          Delete
        </button>
      </summary>
      <div class="grid">
        ${$("Name", X(e.name, (e) => this.setField([...n, "name"], e || void 0), { placeholder: "e.g. Main intake" }))}
        ${$("Kind", Q(e.kind, Object.keys(K).map((e) => ({
			value: e,
			label: K[e]
		})), (e) => this.setField([...n, "kind"], e)))}
        ${$("Max flow (L/min)", Z(e.max_flow_lpm, (e) => this.setField([...n, "max_flow_lpm"], e), {
			min: 0,
			placeholder: "Unknown"
		}))}
        ${$("Supply pressure (bar)", Z(e.pressure_bar, (e) => this.setField([...n, "pressure_bar"], e), {
			min: 0,
			placeholder: "Optional"
		}))}
        ${e.kind === "pump" ? $("Max pressure (bar)", Z(e.max_pressure_bar, (e) => this.setField([...n, "max_pressure_bar"], e), {
			min: 0,
			placeholder: "Optional"
		})) : N}
        ${lr.has(e.kind) ? $("Volume (L)", Z(e.volume_l, (e) => this.setField([...n, "volume_l"], e), {
			min: 0,
			placeholder: "Optional"
		})) : N}
      </div>
    </details>`;
	}
	renderEdge(e, t) {
		let n = this.config, r = [
			"hydraulics",
			"edges",
			t
		], i = n.hydraulics.nodes.map((e) => ({
			value: e.id,
			label: `${e.name || e.id} (${K[e.kind] ?? e.kind})`
		})), a = (e) => n.hydraulics.nodes.find((t) => t.id === e)?.name || e, o = `edge:${e.from}:${e.to}:${t}`, s = sr(e);
		return A`<details
      class="card collapsible"
      ?open=${!this.collapsed.has(o)}
      @toggle=${(e) => this.recordToggle(o, e)}
    >
      <summary class="card-head">
        <div class="card-title">
          <span class="collapse-caret" aria-hidden="true">▸</span>
          <h3>${a(e.from)} → ${a(e.to)}</h3>
          <span class="collapsed-summary">${s}</span>
        </div>
        <button
          class="danger small"
          @click=${(e) => {
			e.preventDefault(), e.stopPropagation(), this.removeEdge(t);
		}}
        >
          Delete
        </button>
      </summary>
      <div class="grid">
        ${$("From", Q(e.from, i, (e) => this.setField([...r, "from"], e)))}
        ${$("To", Q(e.to, i, (e) => this.setField([...r, "to"], e)))}
        ${$("Max flow (L/min)", Z(e.max_flow_lpm, (e) => this.setField([...r, "max_flow_lpm"], e), {
			min: 0,
			placeholder: "Unknown"
		}))}
        ${$("Length (m)", Z(e.length_m, (e) => this.setField([...r, "length_m"], e), {
			min: 0,
			placeholder: "Optional"
		}))}
        ${$("Diameter (mm)", Z(e.diameter_mm, (e) => this.setField([...r, "diameter_mm"], e), {
			min: 0,
			placeholder: "Optional"
		}))}
      </div>
    </details>`;
	}
	renderHydraulicSvg(e) {
		let { nodes: t, edges: n } = e.hydraulics;
		if (t.length === 0) return A``;
		let { width: r, height: i, boxes: a } = function(e, t) {
			let n = new Map(e.map((e) => [e.id, e])), r = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), a = /* @__PURE__ */ new Set();
			for (let t of e) r.set(t.id, []), i.set(t.id, []);
			for (let e of t) n.has(e.from) && n.has(e.to) && (r.get(e.from).push(e.to), i.get(e.to).push(e.from), a.add(e.to));
			let o = e.filter((e) => !a.has(e.id)).map((e) => e.id), s = /* @__PURE__ */ new Map(), c = new Map(e.map((e) => [e.id, i.get(e.id).length])), l = [...o];
			for (let e of o) s.set(e, 0);
			for (let e = 0; e < l.length; e += 1) {
				let t = l[e], n = s.get(t) ?? 0;
				for (let e of r.get(t) ?? []) {
					s.set(e, Math.max(s.get(e) ?? 0, n + 1));
					let t = (c.get(e) ?? 1) - 1;
					c.set(e, t), t === 0 && l.push(e);
				}
			}
			for (let t of e) s.has(t.id) || (s.set(t.id, 0), o.push(t.id));
			let u = new Map(e.map((e) => [e.id, []]));
			for (let t of e) {
				let e = i.get(t.id) ?? [];
				e.length > 0 && u.get(e[0]).push(t.id);
			}
			let d = Math.max(0, ...s.values()), f = Array.from({ length: d + 1 }, () => []);
			for (let t of e) f[s.get(t.id) ?? 0].push(t.id);
			let ee = new Map(e.map((e) => [e.id, function(e) {
				let t = e.name || e.id, n = [K[e.kind] ?? e.kind];
				G(e.max_flow_lpm) ? n.push(`${W(e.max_flow_lpm, 1)} L/min`) : G(e.volume_l) && n.push(`${W(e.volume_l, 0)} L`);
				let r = n.join(" · ");
				return {
					title: t,
					subtitle: r,
					width: Math.max(dr, Math.min(ei, Math.ceil(Math.max(t.length * 6.9, r.length * 5.7)) + J + ri))
				};
			}(e)])), te = f.map((e) => Math.max(0, ...e.map((e) => ee.get(e).width))), p = [], m = ni;
			for (let e = 0; e <= d; e += 1) p.push(m), m += te[e] + ti;
			let ne = m - ti + ni, h = /* @__PURE__ */ new Map(), g = /* @__PURE__ */ new Set(), _ = 0, v = (e) => {
				let t = h.get(e);
				if (t !== void 0) return t;
				if (g.has(e)) return 0;
				g.add(e);
				let n = u.get(e) ?? [], r;
				if (n.length === 0) r = _ * 76, _ += 1;
				else {
					let e = n.map(v);
					r = (e[0] + e[e.length - 1]) / 2;
				}
				return g.delete(e), h.set(e, r), r;
			};
			for (let e of o) v(e);
			for (let t of e) v(t.id);
			let y = (e, t) => {
				if (t < 0) return !1;
				let n = s.get(e) ?? 0;
				for (let r of f[n]) {
					if (r === e) continue;
					let n = h.get(r) ?? 0;
					if (!(t + 76 <= n || n + 76 <= t)) return !1;
				}
				return !0;
			}, b = (e, t) => {
				if (y(e, t)) return t;
				let n = s.get(e) ?? 0, r = [0, t];
				for (let t of f[n]) {
					if (t === e) continue;
					let n = h.get(t) ?? 0;
					r.push(n - 76, n + 76);
				}
				let i = t, a = 1e400;
				for (let n of r) {
					if (!y(e, n)) continue;
					let r = Math.abs(n - t);
					(r < a || r === a && n < i) && (i = n, a = r);
				}
				return a === 1e400 ? t : i;
			};
			for (let e = 1; e <= d; e += 1) {
				let t = [];
				for (let n of f[e]) {
					let e = [...new Set(i.get(n) ?? [])];
					if (e.length > 1) {
						let r = e.map((e) => (h.get(e) ?? 0) + q / 2), i = r.reduce((e, t) => e + t, 0) / r.length;
						t.push({
							id: n,
							desired: i - q / 2
						});
					} else e.length === 1 && (u.get(e[0]) ?? []).length === 1 && t.push({
						id: n,
						desired: h.get(e[0]) ?? 0
					});
				}
				t.sort((e, t) => e.desired - t.desired);
				for (let e of t) h.set(e.id, b(e.id, e.desired));
			}
			let x = Math.max(0, ...h.values()) + q + 52, S = /* @__PURE__ */ new Map();
			for (let t of e) {
				let e = s.get(t.id) ?? 0, n = ee.get(t.id);
				S.set(t.id, {
					node: t,
					x: p[e] + (te[e] - n.width) / 2,
					y: (h.get(t.id) ?? 0) + ni,
					width: n.width,
					title: n.title,
					subtitle: n.subtitle
				});
			}
			return {
				width: ne,
				height: x,
				boxes: S
			};
		}(t, n);
		return A`<svg viewBox="0 0 ${r} ${i}" class="hydraulic-svg">
      ${n.map((e) => {
			let t = a.get(e.from), n = a.get(e.to);
			if (!t || !n) return N;
			let r = t.x + t.width, i = t.y + q / 2, o = n.x, s = n.y + q / 2, c = Math.max(22, (o - r) * .55), l = (r + o - 2) / 2, u = (i + s) / 2, d = t.title, f = n.title;
			return j`<g class="hydraulic-edge">
          <path
            d="M ${r} ${i} C ${r + c} ${i} ${o - c} ${s} ${o - 2} ${s}"
            fill="none"
            stroke="#78909c"
            stroke-width="2"
          />
          <polygon
            points="${o - 10},${s - 5} ${o - 2},${s} ${o - 10},${s + 5}"
            fill="#78909c"
          />
          ${G(e.max_flow_lpm) ? j`<text x=${l} y=${u - 7} text-anchor="middle" class="svg-edge-label">
                ${W(e.max_flow_lpm, 1)} L/min
              </text>` : N}
          <title>${d} → ${f} · ${sr(e)}</title>
        </g>`;
		})}
      ${t.map((e) => {
			let t = a.get(e.id);
			if (!t) return N;
			let n = cr[e.kind] ?? "#607d8b", r = t.y + q / 2, i = t.width - J - ri, o = ai(t.title, i, 6.9), s = ai(t.subtitle, i, 5.7);
			return j`<g class="hydraulic-node">
          <g transform="translate(${t.x} ${t.y})">
            ${function(e, t, n, r) {
				return e === "rainwater" ? j`<rect width=${t} height=${n} rx=${n / 2} fill=${r} />` : e === "reservoir" ? j`<path d="M 12 0 H ${t - 12} C ${t - 2} 0 ${t} ${n * .28} ${t} ${n / 2} C ${t} ${n * .72} ${t - 2} ${n} ${t - 12} ${n} H 12 C 2 ${n} 0 ${n * .72} 0 ${n / 2} C 0 ${n * .28} 2 0 12 0 Z" fill=${r} />` : e === "pump" ? j`<path d="M ${13} 0 H ${t - 13} L ${t} ${13} V ${n - 13} L ${t - 13} ${n} H ${13} L 0 ${n - 13} V ${13} Z" fill=${r} />` : e === "manifold" ? j`<path d="M ${15} 0 H ${t - 15} L ${t} ${n / 2} L ${t - 15} ${n} H ${15} L 0 ${n / 2} Z" fill=${r} />` : j`<path d="M 12 0 H ${t - 14} L ${t} ${n / 2} L ${t - 14} ${n} H 12 Q 0 ${n} 0 ${n - 12} V 12 Q 0 0 12 0 Z" fill=${r} />`;
			}(e.kind, t.width, q, n)}
          </g>
          <circle cx=${t.x + 24} cy=${r} r="12" fill="rgba(255, 255, 255, 0.18)" />
          <g
            class="hydraulic-icon hydraulic-node-icon"
            transform="translate(${t.x + 16} ${t.y + 19})"
          >
            ${ii(e.kind)}
          </g>
          <text x=${t.x + J} y=${r - 2} class="svg-node-title">
            ${o}
          </text>
          <text x=${t.x + J} y=${r + 12} class="svg-node-sub">
            ${s}
          </text>
          <title>
            ${t.title} · ${K[e.kind] ?? e.kind} · ${or(e)}
          </title>
        </g>`;
		})}
    </svg>`;
	}
	renderPreview() {
		let e = this.config;
		if (e.sequences.length === 0) return A`<div class="card empty">
        Create at least one sequence first, then preview its timeline and diagnostics here.
      </div>`;
		let t = e.sequences.some((e) => e.id === this.previewSeq) ? this.previewSeq : e.sequences[0].id;
		return A`
      <div class="section-head">
        <div>
          <h2>Timeline preview</h2>
          <p class="muted">
            Run the Python planner against the current editor state to inspect valve timing, concurrency and
            hydraulic capacity warnings.
          </p>
        </div>
      </div>
      <div class="card">
        <div class="grid">
          ${$("Sequence", Q(t, e.sequences.map((e) => ({
			value: e.id,
			label: `${e.name || e.id} (${e.id})`
		})), (e) => {
			this.previewSeq = e, this.plan = null, this.previewError = null;
		}))}
          ${$("Runtime mode", Q(this.previewMode, [{
			value: "scale",
			label: "Scale durations by factor"
		}, {
			value: "duration",
			label: "Fit into total duration"
		}], (e) => {
			this.previewMode = e === "duration" ? "duration" : "scale", this.plan = null, this.previewError = null;
		}))}
          ${this.previewMode === "scale" ? $("Scale factor", Z(this.previewScale, (e) => {
			this.previewScale = e ?? 1, this.plan = null, this.previewError = null;
		}, { min: .001 })) : $("Total duration (min)", Z(this.previewDurationMin, (e) => {
			this.previewDurationMin = e ?? 10, this.plan = null, this.previewError = null;
		}, { min: 0 }))}
          <div class="field align-end">
            <span class="label">&nbsp;</span>
            <button
              class="primary"
              ?disabled=${this.previewLoading || !t}
              @click=${this.runPreview}
            >
              ${this.previewLoading ? "Computing…" : "Compute timeline"}
            </button>
          </div>
        </div>
        <p class="hint">
          Preview validates the complete configuration and does not save anything. Warnings are advisory;
          errors block the run.
        </p>
      </div>
      ${this.previewError ? A`<div class="banner error"><strong>Preview failed:</strong> ${this.previewError}</div>` : N}
      ${this.plan ? this.renderPlan(this.plan) : A`<div class="card empty">Choose a sequence and runtime mode, then compute the timeline.</div>`}
    `;
	}
	renderPlan(e) {
		let t = Math.max(e.total_duration_s, 1), n = /* @__PURE__ */ new Map();
		for (let t of e.leaves) n.has(t.zone_id) || n.set(t.zone_id, {
			name: t.zone_name || t.zone_id,
			leaves: []
		}), n.get(t.zone_id).leaves.push(t);
		let r = Array.from(n.entries()), i = [
			0,
			.25,
			.5,
			.75,
			1
		], a = this.config;
		return A`
      <div class="stat-grid">
        <div class="stat">
          <span class="muted small">Total duration</span>
          <strong>${U(e.total_duration_s)}</strong>
        </div>
        <div class="stat">
          <span class="muted small">Scale factor</span>
          <strong>×${W(e.scale, 3)}</strong>
        </div>
        <div class="stat">
          <span class="muted small">Activations</span>
          <strong>${e.leaves.length}</strong>
        </div>
        <div class="stat">
          <span class="muted small">Zones involved</span>
          <strong>${r.length}</strong>
        </div>
        <div class="stat">
          <span class="muted small">Errors / warnings</span>
          <strong class="${e.analysis.errors.length ? "error-text" : ""}">
            ${e.analysis.errors.length} / ${e.analysis.warnings.length + e.config_warnings.length}
          </strong>
        </div>
      </div>

      ${e.analysis.errors.length > 0 ? A`<div class="banner error">
            <strong>Errors — this sequence cannot run as planned</strong>
            <ul>
              ${e.analysis.errors.map((e) => A`<li>${e}</li>`)}
            </ul>
          </div>` : N}
      ${e.analysis.warnings.length + e.config_warnings.length > 0 ? A`<div class="banner warn">
            <strong>Warnings</strong>
            <ul>
              ${e.analysis.warnings.map((e) => A`<li>${e}</li>`)}
              ${e.config_warnings.map((e) => A`<li>${e}</li>`)}
            </ul>
          </div>` : A`<div class="banner ok">No errors or warnings for this plan.</div>`}

      <div class="card">
        <h3>Timeline</h3>
        <div class="gantt">
          <div class="gantt-row gantt-axis-row">
            <div class="gantt-label muted small">Zone</div>
            <div class="gantt-track axis">
              ${i.map((t) => A`<span class="tick" style="left:${t * 100}%">
                    ${U(e.total_duration_s * t)}
                  </span>`)}
            </div>
          </div>
          ${r.map(([n, r]) => A`<div class="gantt-row">
              <div class="gantt-label">${r.name}</div>
              <div class="gantt-track">
                ${r.leaves.map((n) => {
			let i = n.start_s / t * 100, a = Math.max(n.duration_s / t * 100, .8), o = n.duration_s >= e.total_duration_s * .12 ? U(n.duration_s) : "";
			return A`<div
                    class="gantt-bar"
                    style="left:${i}%;width:${a}%"
                    title="${r.name}: ${U(n.start_s)} → ${U(n.end_s)} (${U(n.duration_s)})"
                  >
                    ${o}
                  </div>`;
		})}
              </div>
            </div>`)}
        </div>
      </div>

      <div class="card">
        <h3>Zone metrics</h3>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Zone</th>
                <th>Total runtime</th>
                <th>Flow (L/min)</th>
                <th>Mapped area (m²)</th>
                <th>Precipitation (mm/h)</th>
              </tr>
            </thead>
            <tbody>
              ${Object.entries(e.zone_metrics).map(([t, n]) => A`<tr>
                <td>${((e) => a.zones.find((t) => t.id === e)?.name || e)(t)}</td>
                <td>${U(e.zone_totals[t] ?? 0)}</td>
                <td>${W(n.flow_lpm, 2)}</td>
                <td>${W(n.area_m2, 1)}</td>
                <td>${W(n.precip_mm_h, 2)}</td>
              </tr>`)}
            </tbody>
          </table>
        </div>
      </div>
    `;
	}
};
cn = ea, cn.properties = {
	hass: { attribute: !1 },
	config: { state: !0 },
	loading: { state: !0 },
	saving: { state: !0 },
	dirty: { state: !0 },
	error: { state: !0 },
	status: { state: !0 },
	warnings: { state: !0 },
	entryId: { state: !0 },
	tab: { state: !0 },
	plan: { state: !0 },
	previewSeq: { state: !0 },
	previewMode: { state: !0 },
	previewScale: { state: !0 },
	previewDurationMin: { state: !0 },
	previewLoading: { state: !0 },
	previewError: { state: !0 }
}, cn.styles = e`
    :host {
      display: block;
      min-height: 100vh;
      background: var(--primary-background-color, #fafafa);
      color: var(--primary-text-color, #212121);
      font-family: var(--paper-font-body1_-_font-family, Roboto, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
      font-size: 14px;
      line-height: 1.45;
    }

    * {
      box-sizing: border-box;
    }

    .page {
      max-width: 1240px;
      margin: 0 auto;
      padding: 16px 24px 80px;
    }

    .topbar {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      padding: 6px 0 18px;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .logo {
      font-size: 30px;
      line-height: 1;
    }

    h1 {
      font-size: 22px;
      font-weight: 600;
      margin: 0;
    }

    h2 {
      font-size: 18px;
      font-weight: 600;
      margin: 0;
    }

    h3 {
      font-size: 16px;
      font-weight: 600;
      margin: 0;
    }

    h4 {
      font-size: 14px;
      font-weight: 600;
      margin: 0;
    }

    p {
      margin: 4px 0;
    }

    .spacer {
      flex: 1 1 auto;
    }

    .muted {
      color: var(--secondary-text-color, #727272);
    }

    .small {
      font-size: 12px;
    }

    .hint {
      color: var(--secondary-text-color, #727272);
      font-size: 12px;
    }

    .error-text {
      color: var(--error-color, #c62828);
    }

    button {
      font: inherit;
      font-weight: 500;
      border-radius: 6px;
      border: 1px solid var(--divider-color, #e0e0e0);
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #212121);
      padding: 7px 13px;
      cursor: pointer;
      transition: background 120ms ease, border-color 120ms ease, opacity 120ms ease;
    }

    button:hover:not(:disabled) {
      border-color: var(--primary-color, #03a9f4);
    }

    button:disabled {
      opacity: 0.45;
      cursor: default;
    }

    button.primary {
      background: var(--primary-color, #03a9f4);
      color: var(--text-primary-color, #fff);
      border-color: transparent;
    }

    button.danger {
      color: var(--error-color, #c62828);
    }

    button.small {
      padding: 4px 9px;
      font-size: 12px;
    }

    button.icon-button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 28px;
      padding: 2px 8px;
      font-size: 16px;
      line-height: 1;
    }

    button.icon-button svg {
      display: block;
    }

    .tabs {
      display: flex;
      gap: 2px;
      flex-wrap: wrap;
      border-bottom: 1px solid var(--divider-color, #e0e0e0);
      margin-bottom: 18px;
    }

    .tab {
      border: none;
      border-bottom: 2px solid transparent;
      border-radius: 0;
      background: transparent;
      padding: 10px 14px;
      color: var(--secondary-text-color, #727272);
    }

    .tab:hover:not(:disabled) {
      border-color: transparent;
      color: var(--primary-text-color, #212121);
    }

    .tab.active {
      border-bottom-color: var(--primary-color, #03a9f4);
      color: var(--primary-color, #03a9f4);
      font-weight: 600;
    }

    .card {
      background: var(--ha-card-background, var(--card-background-color, #fff));
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: var(--ha-card-border-radius, 12px);
      box-shadow: var(--ha-card-box-shadow, 0 1px 3px rgba(0, 0, 0, 0.08));
      padding: 16px;
      margin-bottom: 16px;
    }

    .card.empty {
      color: var(--secondary-text-color, #727272);
      text-align: center;
      padding: 28px 16px;
    }

    details.collapsible > summary {
      cursor: pointer;
      list-style: none;
      user-select: none;
    }

    details.collapsible > summary::-webkit-details-marker {
      display: none;
    }

    details.collapsible > summary:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: 4px;
      border-radius: 6px;
    }

    details.collapsible:not([open]) > summary {
      margin-bottom: 0;
    }

    .collapse-caret {
      display: inline-block;
      font-size: 16px;
      line-height: 1;
      color: var(--secondary-text-color, #727272);
      transition: transform 120ms ease;
    }

    details.collapsible[open] > summary .collapse-caret {
      transform: rotate(90deg);
    }

    .collapsed-summary {
      display: none;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      color: var(--secondary-text-color, #727272);
    }

    .collapsed-summary svg {
      flex-shrink: 0;
    }

    details.collapsible:not([open]) > summary .collapsed-summary {
      display: inline-flex;
    }

    .section-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      margin: 4px 0 16px;
    }

    .section-head.compact {
      margin-top: 24px;
    }

    .card-head,
    .sub-head,
    .subcard-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }

    .card-head {
      margin-bottom: 12px;
    }

    .card-title {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .id-chip,
    .chip,
    .kind-badge,
    .step-badge {
      display: inline-flex;
      align-items: center;
      border-radius: 999px;
      padding: 2px 8px;
      font-size: 11px;
      line-height: 1.5;
      background: var(--secondary-background-color, #eeeeee);
      color: var(--secondary-text-color, #616161);
      white-space: nowrap;
    }

    .id-chip {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }

    .chip.ok {
      background: rgba(46, 125, 50, 0.14);
      color: var(--success-color, #2e7d32);
    }

    .chip.warn {
      background: rgba(239, 108, 0, 0.16);
      color: var(--warning-color, #ef6c00);
    }

    .kind-badge {
      color: #fff;
      font-weight: 600;
      gap: 4px;
    }

    .hydraulic-icon {
      flex: none;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 12px;
      align-items: start;
    }

    .area-fields {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .field-row {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      align-items: start;
    }

    .field-row.single {
      grid-template-columns: minmax(0, 1fr);
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }

    .field .label {
      font-size: 12px;
      font-weight: 500;
      color: var(--secondary-text-color, #616161);
    }

    .field.align-end {
      justify-content: flex-end;
    }

    ha-entity-picker {
      display: block;
      width: 100%;
    }

    input[type="text"],
    input[type="number"],
    input[type="time"],
    select,
    textarea {
      font: inherit;
      width: 100%;
      padding: 7px 9px;
      border-radius: 6px;
      border: 1px solid var(--divider-color, #d0d0d0);
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #212121);
      min-width: 0;
    }

    input:focus,
    select:focus,
    textarea:focus {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: -1px;
    }

    input.mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 13px;
    }

    textarea {
      resize: vertical;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }

    .color-field {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .color-field input[type="color"] {
      width: 52px;
      height: 36px;
      padding: 2px;
      border: 1px solid var(--divider-color, #d0d0d0);
      border-radius: 6px;
      background: var(--card-background-color, #fff);
      cursor: pointer;
    }

    .check {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      cursor: pointer;
      user-select: none;
    }

    .check input {
      width: 16px;
      height: 16px;
      accent-color: var(--primary-color, #03a9f4);
    }

    .check.compact {
      font-size: 12px;
      gap: 4px;
    }

    .check-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 12px;
      padding: 4px 0;
    }

    .row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .row.wrap {
      margin-top: 10px;
    }

    .subsection {
      border-top: 1px solid var(--divider-color, #e0e0e0);
      margin-top: 14px;
      padding-top: 12px;
    }

    .subsection h4 {
      margin-bottom: 8px;
    }

    .sub-head {
      margin-bottom: 8px;
    }

    .subcard {
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      padding: 10px 12px;
      margin-top: 10px;
      background: var(--secondary-background-color, rgba(0, 0, 0, 0.02));
    }

    .subcard-head {
      margin-bottom: 8px;
    }

    .banner {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      border-radius: 8px;
      padding: 10px 14px;
      margin-bottom: 14px;
      border: 1px solid transparent;
    }

    .banner ul {
      margin: 6px 0 0;
      padding-left: 20px;
    }

    .banner.error {
      background: rgba(198, 40, 40, 0.09);
      border-color: rgba(198, 40, 40, 0.35);
      color: var(--error-color, #c62828);
    }

    .banner.warn {
      background: rgba(239, 108, 0, 0.1);
      border-color: rgba(239, 108, 0, 0.35);
      color: #a34c00;
    }

    .banner.ok {
      background: rgba(46, 125, 50, 0.1);
      border-color: rgba(46, 125, 50, 0.3);
      color: var(--success-color, #2e7d32);
    }

    .split {
      display: grid;
      grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
      gap: 16px;
      align-items: start;
    }

    .preview-card {
      position: sticky;
      top: 16px;
    }

    .svg-wrap {
      border-radius: 8px;
      overflow: auto;
      background: var(--secondary-background-color, #f5f5f5);
      border: 1px solid var(--divider-color, #e0e0e0);
      padding: 8px;
    }

    .layout-wrap {
      max-height: 520px;
    }

    .layout-svg {
      display: block;
      width: 100%;
      height: 420px;
    }

    .hydraulic-svg {
      display: block;
      width: 100%;
      min-width: 420px;
      max-height: 520px;
    }

    .hydraulic-legend {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 14px;
      margin: 8px 0 10px;
      font-size: 12px;
      color: var(--secondary-text-color, #616161);
    }

    .hydraulic-legend-item {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }

    .hydraulic-legend-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      color: #fff;
    }

    .hydraulic-node-icon {
      color: rgba(255, 255, 255, 0.95);
    }

    .svg-label {
      font-size: 11px;
      fill: #455a64;
      font-family: sans-serif;
    }

    .svg-edge-label {
      font-size: 10.5px;
      fill: #455a64;
      font-family: sans-serif;
      paint-order: stroke;
      stroke: var(--secondary-background-color, #f5f5f5);
      stroke-width: 4px;
      stroke-linejoin: round;
    }

    .svg-node-title {
      font-size: 12px;
      font-weight: 600;
      fill: #fff;
      font-family: sans-serif;
    }

    .svg-node-sub {
      font-size: 10px;
      fill: rgba(255, 255, 255, 0.85);
      font-family: sans-serif;
    }

    .step-leaf {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      padding: 8px 10px;
      border-radius: 8px;
      background: var(--card-background-color, #fff);
      border: 1px solid var(--divider-color, #e0e0e0);
    }

    .step-leaf-main {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      flex: 1 1 auto;
    }

    .step-leaf-main select {
      width: auto;
      min-width: 180px;
      flex: 1 1 180px;
    }

    .inline-field {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: var(--secondary-text-color, #616161);
      white-space: nowrap;
    }

    .inline-field input {
      width: 90px;
    }

    .step-badge {
      font-weight: 600;
      background: rgba(3, 169, 244, 0.14);
      color: var(--primary-color, #0277bd);
    }

    .step-badge.serial {
      background: rgba(106, 27, 154, 0.12);
      color: #6a1b9a;
    }

    .step-badge.parallel {
      background: rgba(239, 108, 0, 0.14);
      color: #bf5600;
    }

    .step-group {
      border: 1px solid var(--divider-color, #d0d0d0);
      border-left: 3px solid #6a1b9a;
      border-radius: 8px;
      padding: 10px;
      background: var(--secondary-background-color, rgba(0, 0, 0, 0.015));
    }

    .step-group.parallel {
      border-left-color: #ef6c00;
    }

    .step-group-head {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 8px;
    }

    .step-group-head select {
      width: auto;
      min-width: 210px;
    }

    .step-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 8px;
    }

    .stat-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 12px;
      margin-bottom: 16px;
    }

    .stat {
      display: flex;
      flex-direction: column;
      gap: 4px;
      background: var(--ha-card-background, var(--card-background-color, #fff));
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 10px;
      padding: 10px 14px;
    }

    .stat strong {
      font-size: 18px;
      font-weight: 600;
    }

    .gantt {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .gantt-row {
      display: grid;
      grid-template-columns: 130px minmax(0, 1fr);
      gap: 10px;
      align-items: center;
    }

    .gantt-label {
      font-size: 13px;
      font-weight: 500;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .gantt-track {
      position: relative;
      height: 28px;
      background: var(--secondary-background-color, #f0f0f0);
      border-radius: 6px;
      overflow: hidden;
    }

    .gantt-track.axis {
      height: 20px;
      background: transparent;
      overflow: visible;
    }

    .gantt-axis-row {
      margin-bottom: 2px;
    }

    .tick {
      position: absolute;
      top: 0;
      transform: translateX(-50%);
      font-size: 10px;
      color: var(--secondary-text-color, #757575);
      white-space: nowrap;
    }

    .gantt-row:first-child .tick:first-child {
      transform: translateX(0);
    }

    .gantt-row:first-child .tick:last-child {
      transform: translateX(-100%);
    }

    .gantt-bar {
      position: absolute;
      top: 3px;
      bottom: 3px;
      border-radius: 5px;
      background: linear-gradient(180deg, var(--primary-color, #03a9f4), #0277bd);
      color: #fff;
      font-size: 11px;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      white-space: nowrap;
      padding: 0 4px;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
    }

    .table-wrap {
      overflow-x: auto;
    }

    table {
      width: 100%;
      border-collapse: collapse;
    }

    th,
    td {
      text-align: left;
      padding: 8px 10px;
      border-bottom: 1px solid var(--divider-color, #e0e0e0);
      white-space: nowrap;
    }

    th {
      font-size: 12px;
      font-weight: 600;
      color: var(--secondary-text-color, #616161);
    }

    tr:last-child td {
      border-bottom: none;
    }

    @media (max-width: 920px) {
      .page {
        padding: 12px 12px 64px;
      }

      .split {
        grid-template-columns: minmax(0, 1fr);
      }

      .preview-card {
        position: static;
      }

      .gantt-row {
        grid-template-columns: 86px minmax(0, 1fr);
      }
    }

    @media (max-width: 560px) {
      .field-row {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `, customElements.get("irrigate-configurator") || customElements.define("irrigate-configurator", ea);
export { ea as IrrigateConfigurator };
