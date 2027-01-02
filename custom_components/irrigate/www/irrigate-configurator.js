// node_modules/@lit/reactive-element/css-tag.js
var o = globalThis, h = o.ShadowRoot && (o.ShadyCSS === void 0 || o.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, g = Symbol(), _ = /* @__PURE__ */ new WeakMap(), i = class {
	constructor(e, t, n) {
		if (this._$cssResult$ = !0, n !== g) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
		this.cssText = e, this.t = t;
	}
	get styleSheet() {
		let e = this.o, t = this.t;
		if (h && e === void 0) {
			let n = t !== void 0 && t.length === 1;
			n && (e = _.get(t)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), n && _.set(t, e));
		}
		return e;
	}
	toString() {
		return this.cssText;
	}
}, a = (e) => new i(typeof e == "string" ? e : e + "", void 0, g), e = (e, ...t) => new i(e.length === 1 ? e[0] : t.reduce((t, n, r) => t + ((e) => {
	if (!0 === e._$cssResult$) return e.cssText;
	if (typeof e == "number") return e;
	throw Error("Value passed to 'css' function must be a 'css' function result: " + e + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
})(n) + e[r + 1], e[0]), e, g), s = (e, t) => {
	if (h) e.adoptedStyleSheets = t.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
	else for (let n of t) {
		let t = document.createElement("style"), r = o.litNonce;
		r !== void 0 && t.setAttribute("nonce", r), t.textContent = n.cssText, e.appendChild(t);
	}
}, c = h ? (e) => e : (e) => e instanceof CSSStyleSheet ? ((e) => {
	let t = "";
	for (let n of e.cssRules) t += n.cssText;
	return a(t);
})(e) : e, 
// node_modules/@lit/reactive-element/reactive-element.js
{ is: l, defineProperty: u, getOwnPropertyDescriptor: d, getOwnPropertyNames: f, getOwnPropertySymbols: p, getPrototypeOf: m } = Object, t = globalThis, n = t.trustedTypes, ee = n ? n.emptyScript : "", r = t.reactiveElementPolyfillSupport, v = (e, t) => e, y = {
	toAttribute(e, t) {
		switch (t) {
			case Boolean:
				e = e ? ee : null;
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
}, te = (e, t) => !l(e, t), ne = {
	attribute: !0,
	type: String,
	converter: y,
	reflect: !1,
	useDefault: !1,
	hasChanged: te
};
Symbol.metadata ??= Symbol("metadata"), t.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var b = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ??= []).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = ne) {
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
		return this.elementProperties.get(e) ?? ne;
	}
	static _$Ei() {
		if (this.hasOwnProperty(v("elementProperties"))) return;
		let e = m(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(v("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(v("properties"))) {
			let e = this.properties, t = [...f(e), ...p(e)];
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
			let i = (n.converter?.toAttribute === void 0 ? y : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? y : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ??= a.getPropertyOptions(e), !((n.hasChanged ?? te)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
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
b.elementStyles = [], b.shadowRootOptions = { mode: "open" }, b[v("elementProperties")] = /* @__PURE__ */ new Map(), b[v("finalized")] = /* @__PURE__ */ new Map(), r?.({ ReactiveElement: b }), (t.reactiveElementVersions ??= []).push("2.1.2");
// node_modules/lit-html/lit-html.js
var re = globalThis, ie = (e) => e, ae = re.trustedTypes, oe = ae ? ae.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, se = "$lit$", x = `lit$${Math.random().toFixed(9).slice(2)}$`, ce = "?" + x, le = `<${ce}>`, S = document, C = () => S.createComment(""), ue = (e) => e === null || typeof e != "object" && typeof e != "function", de = Array.isArray, et = "[ 	\n\f\r]", tt = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, nt = /-->/g, rt = />/g, w = RegExp(`>|${et}(?:([^\\s"'>=/]+)(${et}*=${et}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), it = /'/g, at = /"/g, ot = /^(?:script|style|textarea|title)$/i, st = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), T = st(1), E = st(2), D = Symbol.for("lit-noChange"), O = Symbol.for("lit-nothing"), ct = /* @__PURE__ */ new WeakMap(), k = S.createTreeWalker(S, 129);
function lt(e, t) {
	if (!de(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return oe === void 0 ? t : oe.createHTML(t);
}
var ut = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = tt;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, (c = o.exec(n)) !== null);) u = o.lastIndex, o === tt ? c[1] === "!--" ? o = nt : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = w) : (ot.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = w) : o = rt : o === w ? c[0] === ">" ? (o = i ?? tt, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? w : c[3] === "\"" ? at : it) : o === at || o === it ? o = w : o === nt || o === rt ? o = tt : (o = w, i = void 0);
		let d = o === w && e[t + 1].startsWith("/>") ? " " : "";
		a += o === tt ? n + le : l >= 0 ? (r.push(s), n.slice(0, l) + se + n.slice(l) + x + d) : n + x + (l === -2 ? t : d);
	}
	return [lt(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, dt = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = ut(t, n);
		if (this.el = e.createElement(l, r), k.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = k.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(se)) {
					let t = u[o++], n = i.getAttribute(e).split(x), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? rn : r[1] === "?" ? an : r[1] === "@" ? on : nn
					}), i.removeAttribute(e);
				} else e.startsWith(x) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (ot.test(i.tagName)) {
					let e = i.textContent.split(x), t = e.length - 1;
					if (t > 0) {
						i.textContent = ae ? ae.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], C()), k.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], C());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === ce) c.push({
					type: 2,
					index: a
				});
				else {
					let e = -1;
					for (; (e = i.data.indexOf(x, e + 1)) !== -1;) c.push({
						type: 7,
						index: a
					}), e += x.length - 1;
				}
			}
			a++;
		}
	}
	static createElement(e, t) {
		let n = S.createElement("template");
		return n.innerHTML = e, n;
	}
};
function A(e, t, n = e, r) {
	if (t === D) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = ue(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e))._$AT(e, n, r), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = A(e, i._$AS(e, t.values), i, r)), t;
}
var en = class {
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
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? S).importNode(t, !0);
		k.currentNode = r;
		let i = k.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new tn(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new sn(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = k.nextNode(), a++);
		}
		return k.currentNode = S, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, tn = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = O, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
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
		e = A(this, e, t), ue(e) ? e === O || e == null || e === "" ? (this._$AH !== O && this._$AR(), this._$AH = O) : e !== this._$AH && e !== D && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? ((e) => de(e) || typeof e?.[Symbol.iterator] == "function")(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== O && ue(this._$AH) ? this._$AA.nextSibling.data = e : this.T(S.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = dt.createElement(lt(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new en(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = ct.get(e.strings);
		return t === void 0 && ct.set(e.strings, t = new dt(e)), t;
	}
	k(t) {
		de(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(C()), this.O(C()), this, this.options)) : r = n[i], r._$AI(a), i++;
		i < n.length && (this._$AR(r && r._$AB.nextSibling, i), n.length = i);
	}
	_$AR(e = this._$AA.nextSibling, t) {
		for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
			let t = ie(e).nextSibling;
			ie(e).remove(), e = t;
		}
	}
	setConnected(e) {
		this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
	}
}, nn = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = O, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = O;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = A(this, e, t, 0), (a = !ue(e) || e !== this._$AH && e !== D) && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) (s = A(this, r[n + o], t, o)) === D && (s = this._$AH[o]), a ||= !ue(s) || s !== this._$AH[o], s === O ? e = O : e !== O && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === O ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, rn = class extends nn {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === O ? void 0 : e;
	}
}, an = class extends nn {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== O);
	}
}, on = class extends nn {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = A(this, e, t, 0) ?? O) === D) return;
		let n = this._$AH, r = e === O && n !== O || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== O && (n === O || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, sn = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		A(this, e);
	}
};
(0, re.litHtmlPolyfillSupport)?.(dt, tn), (re.litHtmlVersions ??= []).push("3.3.3");
var cn = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new tn(t.insertBefore(C(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, 
// node_modules/lit-element/lit-element.js
ln = globalThis, j = class extends b {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = cn(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return D;
	}
};
j._$litElement$ = !0, j.finalized = !0, ln.litElementHydrateSupport?.({ LitElement: j }), (0, ln.litElementPolyfillSupport)?.({ LitElement: j }), (ln.litElementVersions ??= []).push("4.2.2");
// src/factories.ts
function M(e) {
	return JSON.parse(JSON.stringify(e));
}
function N(e, t) {
	let n = new Set(t);
	for (let t = 1; t < 1e5; t += 1) {
		let r = `${e}_${t}`;
		if (!n.has(r)) return r;
	}
	return `${e}_${Date.now()}`;
}
function P(e, t) {
	let n = e;
	for (let e of t) {
		if (n == null) return;
		n = n[e];
	}
	return n;
}
function un(e) {
	if (e.trim() === "") return;
	let t = Number(e);
	return Number.isFinite(t) ? t : void 0;
}
function dn(e) {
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
function F(e, t = [0, 0]) {
	let [n, r] = t;
	return e === "circle" ? {
		type: "circle",
		x: n,
		y: r,
		radius: 3,
		sweep_deg: 360,
		azimuth_deg: 0
	} : e === "polygon" ? {
		type: "polygon",
		points: [
			[n, r],
			[n + 5, r],
			[n + 5, r + 5],
			[n, r + 5]
		]
	} : {
		type: "rect",
		x: n,
		y: r,
		width: 5,
		height: 5
	};
}
function er(e) {
	return e.kind === "zone" ? Number(e.duration_s) || 0 : e.kind === "serial" ? e.steps.reduce((e, t) => e + er(t), 0) : e.steps.reduce((e, t) => Math.max(e, er(t)), 0);
}
function I(e) {
	if (e == null || !Number.isFinite(e)) return "—";
	let t = Math.round(e), n = Math.floor(t / 3600), r = Math.floor(t % 3600 / 60), i = t % 60;
	return n > 0 ? `${n}h ${String(r).padStart(2, "0")}m` : r > 0 ? `${r}m ${String(i).padStart(2, "0")}s` : `${i}s`;
}
function L(e, t = 1) {
	return e == null || !Number.isFinite(e) ? "—" : String(Number(e.toFixed(t)));
}
function tr(e) {
	return (e.emitters ?? []).reduce((e, t) => e + (Number(t.flow_lpm) || 0), 0);
}
function nr() {
	return {
		enabled: !0,
		weather_entity: null,
		reference_et_entity: null,
		min_temperature_entity: null,
		max_temperature_entity: null,
		rainfall_entity: null,
		rainfall_effectiveness: .8
	};
}
function rr(e = [0, 0]) {
	return {
		type: "sector",
		flow_lpm: 2,
		position: [e[0], e[1]],
		radius: 3,
		sweep_deg: 360,
		azimuth_deg: 0
	};
}
function ir(e = [0, 0]) {
	return { shape: F("rect", e) };
}
// src/geometry.ts
function ar(e) {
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
function or(e, t) {
	return e === null ? { ...t } : {
		minX: Math.min(e.minX, t.minX),
		minY: Math.min(e.minY, t.minY),
		maxX: Math.max(e.maxX, t.maxX),
		maxY: Math.max(e.maxY, t.maxY)
	};
}
function sr(e, t, n, r, i) {
	let a = Math.max(0, Math.min(360, r));
	if (a >= 359.999) return `M ${e - n} ${t} A ${n} ${n} 0 1 0 ${e + n} ${t} A ${n} ${n} 0 1 0 ${e - n} ${t} Z`;
	let o = (i - a / 2) * Math.PI / 180, s = (i + a / 2) * Math.PI / 180, c = e + n * Math.sin(o), l = t - n * Math.cos(o), u = e + n * Math.sin(s), d = t - n * Math.cos(s);
	return `M ${e} ${t} L ${c} ${l} A ${n} ${n} 0 ${+(a > 180)} 1 ${u} ${d} Z`;
}
// src/main.ts
var cr, lr = 1, ur = 16, dr = 1.25, ei = 3, ti = [
	{
		id: "areas",
		label: "Areas & Layout"
	},
	{
		id: "zones",
		label: "Zones"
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
		id: "weather",
		label: "Weather / ET"
	},
	{
		id: "preview",
		label: "Timeline Preview"
	}
], ni = [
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
], ri = [
	"Mon",
	"Tue",
	"Wed",
	"Thu",
	"Fri",
	"Sat",
	"Sun"
], ii = [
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
], ai = [
	0,
	1,
	2,
	3,
	4,
	5,
	6
], R = [
	"#1565c0",
	"#2e7d32",
	"#6a1b9a",
	"#ef6c00",
	"#00838f",
	"#ad1457",
	"#4527a0"
];
function oi(e, t) {
	return e.color || R[t % R.length];
}
function si(e, t, n) {
	return e.color || R[(t + n + 1) % R.length];
}
function z(e) {
	let t = ar(e);
	return [t.minX, t.minY];
}
function ci(e) {
	if (e.type === "rect") {
		let t = e.rotation_deg ?? 0, n = t ? `, ${L(t, 1)}°` : "";
		return `${L(e.width, 2)} × ${L(e.height, 2)} m @ (${L(e.x, 2)}, ${L(e.y, 2)})${n}`;
	}
	if (e.type === "circle") {
		let t = e.sweep_deg ?? 360, n = e.azimuth_deg ?? 0;
		return `${t >= 359.999 ? `R ${L(e.radius, 2)} m` : `${L(t, 1)}° @ ${L(n, 1)}° · R ${L(e.radius, 2)} m`} @ (${L(e.x, 2)}, ${L(e.y, 2)})`;
	}
	let t = e.points.map(([e]) => e), n = e.points.map(([, e]) => e), r = Math.min(...t), i = Math.min(...n), a = Math.max(...t) - r, o = Math.max(...n) - i;
	return `${e.points.length} pts · ${L(a, 2)} × ${L(o, 2)} m @ (${L(r, 2)}, ${L(i, 2)})`;
}
function li(e) {
	return e.type === "rect" ? E`<svg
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
    </svg>` : e.type === "circle" ? (e.sweep_deg ?? 360) < 359.999 ? E`<svg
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
      </svg>` : E`<svg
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
    </svg>` : E`<svg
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
function ui(e) {
	return e === "reset" ? E`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </svg>` : E`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="M15.5 15.5 21 21" />
    ${e === "zoom-in" ? E`<path d="M7.5 10.5h6M10.5 7.5v6" />` : E`<path d="M7.5 10.5h6" />`}
  </svg>`;
}
function di(e, t) {
	let n = [], r = t.position ? `(${L(t.position[0], 2)}, ${L(t.position[1], 2)})` : "";
	if (t.type === "sector") {
		let e = t.sweep_deg ?? 360, i = t.azimuth_deg ?? 0, a = e >= 359.999 ? `R ${L(t.radius ?? 1, 2)} m` : `${L(e, 1)}° @ ${L(i, 1)}° · R ${L(t.radius ?? 1, 2)} m`;
		n.push(r ? `${a} @ ${r}` : a);
	} else if (t.type === "rect") {
		let e = t.rotation_deg ?? 0, i = e ? `, ${L(e, 1)}°` : "";
		n.push(`${L(t.width ?? 1, 2)} × ${L(t.length ?? 1, 2)} m${r ? ` @ ${r}` : ""}${i}`);
	} else r && n.push(`@ ${r}`);
	if (n.push(`${L(t.flow_lpm, 2)} L/min`), t.area_id) {
		let r = e.areas.find((e) => e.id === t.area_id);
		n.push(r?.name || t.area_id);
	}
	return n.join(" · ");
}
function ea(e, t) {
	let n = (e?.states)?.[t]?.attributes?.friendly_name;
	return typeof n == "string" && n.trim() ? n.trim() : t;
}
function ta(e, t, n) {
	let r = [t.entity_id ? ea(n, t.entity_id) : "No valve entity"], i = t.emitters ?? [];
	i.length > 0 ? (r.push(`${i.length} emitter${i.length === 1 ? "" : "s"}`), r.push(`${L(tr(t), 2)} L/min`)) : t.flow_lpm !== void 0 && r.push(`${L(t.flow_lpm, 2)} L/min`);
	let a = e.controllers.find((e) => e.id === t.controller_id);
	return a && r.push(a.name || a.id), r.join(" · ");
}
function na(e) {
	if (!e) return "";
	let t = new Date(e);
	return Number.isNaN(t.getTime()) ? e : t.toLocaleString();
}
function B(e) {
	return typeof e == "number" && Number.isFinite(e);
}
function ra(e) {
	let t = [];
	return B(e.max_flow_lpm) && t.push(`Max ${L(e.max_flow_lpm, 2)} L/min`), B(e.pressure_bar) && t.push(`${L(e.pressure_bar, 2)} bar`), B(e.max_pressure_bar) && t.push(`Max ${L(e.max_pressure_bar, 2)} bar`), B(e.volume_l) && t.push(`${L(e.volume_l, 1)} L`), t.length > 0 ? t.join(" · ") : "No limits configured";
}
function ia(e) {
	let t = [];
	return B(e.max_flow_lpm) && t.push(`Max ${L(e.max_flow_lpm, 2)} L/min`), B(e.length_m) && t.push(`${L(e.length_m, 1)} m`), B(e.diameter_mm) && t.push(`${L(e.diameter_mm, 1)} mm`), t.length > 0 ? t.join(" · ") : "No limits configured";
}
var V = {
	source: "#1565c0",
	rainwater: "#0097a7",
	reservoir: "#5d4037",
	pump: "#ef6c00",
	manifold: "#6a1b9a",
	zone: "#2e7d32",
	emitter: "#c2185b"
}, H = {
	source: "Mains source",
	rainwater: "Rainwater harvesting",
	reservoir: "Reservoir / tank",
	pump: "Pump",
	manifold: "Manifold / junction",
	zone: "Zone / valve",
	emitter: "Emitter"
}, aa = /* @__PURE__ */ new Set(["rainwater", "reservoir"]), oa = [
	"source",
	"rainwater",
	"reservoir",
	"pump",
	"manifold"
], sa = [
	...oa,
	"zone",
	"emitter"
], U = 54, ca = 142, la = 236, ua = 72, da = 26, eo = 44, to = 24, no = "hydraulics:schematic";
function ro(e) {
	switch (e) {
		case "source": return E`<path d="M8 2c2.2 2.8 4.1 4.9 4.1 7.1a4.1 4.1 0 0 1-8.2 0C3.9 6.9 5.8 4.8 8 2z" />`;
		case "rainwater": return E`<path d="M4.7 9.2a2.4 2.4 0 0 1-.2-4.8 3.4 3.4 0 0 1 6.4-.7 2.8 2.8 0 0 1 0 5.5z" />
        <path d="M5.3 11.2 4.6 12.7M8 11.2l-.7 1.5M10.7 11.2l-.7 1.5" />`;
		case "reservoir": return E`<ellipse cx="8" cy="4.2" rx="5.3" ry="1.9" />
        <path d="M2.7 4.2v7c0 1 2.4 1.9 5.3 1.9s5.3-.9 5.3-1.9v-7" />`;
		case "pump": return E`<circle cx="8" cy="8" r="5.6" />
        <path d="M6.7 5.5 10.4 8l-3.7 2.5z" fill="currentColor" stroke="none" />`;
		case "zone": return E`<path d="M2.5 5.2 8 8l5.5-2.8v5.6L8 8l-5.5 2.8z" />`;
		case "emitter": return E`<path d="M3.5 11.5h4M5.5 11.5V8" />
        <path d="M5.5 8c0-1.8 1.4-2.8 2.6-1.8" />
        <path d="M8.2 6.1 11 4M8.7 8.2l3.1.4M8.3 10l2.3 1.5" />`;
		default: return E`<path d="M2.2 8h4M6.2 8 10.5 4.4M6.2 8l4.3 3.6" />
        <circle cx="2.2" cy="8" r="1.2" />
        <circle cx="11.8" cy="3.8" r="1.2" />
        <circle cx="11.8" cy="12.2" r="1.2" />`;
	}
}
function io(e, t) {
	return Math.max(ca, Math.min(la, Math.ceil(Math.max(e.length * 6.9, t.length * 5.7)) + eo + to));
}
function ao(e) {
	let t = e.name || e.id, n = [H[e.kind] ?? e.kind];
	B(e.max_flow_lpm) ? n.push(`${L(e.max_flow_lpm, 1)} L/min`) : B(e.volume_l) && n.push(`${L(e.volume_l, 0)} L`);
	let r = n.join(" · ");
	return {
		title: t,
		subtitle: r,
		width: io(t, r)
	};
}
function oo(e, t, n) {
	let r = new Set(e.hydraulics.nodes.map((e) => e.id));
	if (t.supply_node && r.has(t.supply_node)) return t.supply_node;
	if (t.controller_id) {
		let n = e.controllers.find((e) => e.id === t.controller_id);
		if (n?.supply_node && r.has(n.supply_node)) return n.supply_node;
	}
	return n.length === 1 ? n[0] : void 0;
}
function so(e, t, n) {
	let r = Math.max(3, Math.floor(t / n));
	return e.length > r ? `${e.slice(0, r - 1)}…` : e;
}
var co = [
	"switch",
	"valve",
	"input_boolean",
	"light",
	"fan"
];
function W(e) {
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
var lo = "irrigate.emitter", uo = "irrigate.cutout", es = "irrigate.sequence", ts = "irrigate.schedule", ns = "irrigate.subarea", G = 1;
function rs(e) {
	return e === void 0 || B(e);
}
function is(e) {
	if (!e || typeof e != "object" || e.type !== "sector" && e.type !== "rect" && e.type !== "drip" || !B(e.flow_lpm) || !Array.isArray(e.position) || e.position.length !== 2 || !e.position.every((e) => B(e)) || e.area_id !== void 0 && typeof e.area_id != "string") return !1;
	for (let t of [
		"radius",
		"sweep_deg",
		"azimuth_deg",
		"width",
		"length",
		"rotation_deg"
	]) if (e[t] !== void 0 && !B(e[t])) return !1;
	return !(e.type === "sector" && !B(e.radius) || e.type === "rect" && (!B(e.width) || !B(e.length)));
}
function as(e) {
	return !e || typeof e != "object" ? !1 : e.type === "rect" ? B(e.x) && B(e.y) && B(e.width) && e.width > 0 && B(e.height) && e.height > 0 && rs(e.rotation_deg) : e.type === "circle" ? B(e.x) && B(e.y) && B(e.radius) && e.radius > 0 && rs(e.sweep_deg) && (e.sweep_deg === void 0 || B(e.sweep_deg) && e.sweep_deg > 0 && e.sweep_deg <= 360) && rs(e.azimuth_deg) : e.type === "polygon" && Array.isArray(e.points) && e.points.length >= 3 && e.points.every((e) => Array.isArray(e) && e.length === 2 && B(e[0]) && B(e[1]));
}
function os(e, t = 0) {
	return t > 64 || !e || typeof e != "object" ? !1 : e.kind === "zone" ? typeof e.zone_id == "string" && e.zone_id.length > 0 && B(e.duration_s) && e.duration_s >= 0 : e.kind === "serial" || e.kind === "parallel" ? Array.isArray(e.steps) && e.steps.length > 0 && e.steps.length <= 200 && e.steps.every((e) => os(e, t + 1)) : !1;
}
function ss(e) {
	return !e || typeof e != "object" ? !1 : typeof e.id == "string" && e.id.length > 0 && (e.name === void 0 || typeof e.name == "string") && os(e.root);
}
function cs(e) {
	return e == null || Array.isArray(e) && e.every(B);
}
function ls(e) {
	return !e || typeof e != "object" ? !1 : (e.name === void 0 || e.name === null || typeof e.name == "string") && (e.color === void 0 || e.color === null || typeof e.color == "string" && /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(e.color)) && as(e.shape);
}
function us(e) {
	var t, n;
	return !e || typeof e != "object" ? !1 : typeof e.id == "string" && e.id.length > 0 && typeof e.sequence_id == "string" && e.sequence_id.length > 0 && (e.name === void 0 || e.name === null || typeof e.name == "string") && (e.enabled === void 0 || e.enabled === null || typeof e.enabled == "boolean") && (e.when === void 0 || e.when === null || (!(t = e.when) || typeof t != "object" ? !1 : t.type === "time" ? typeof t.time == "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t.time) : t.type === "sun" && (t.event === "sunrise" || t.event === "sunset") && (t.offset_s === void 0 || B(t.offset_s)))) && cs(e.months) && cs(e.weekdays) && (e.anchor === void 0 || e.anchor === null || e.anchor === "start" || e.anchor === "finish") && (e.runtime === void 0 || e.runtime === null || (!(n = e.runtime) || typeof n != "object" ? !1 : n.type === "fixed" ? !0 : n.type === "scale" ? n.factor === void 0 || B(n.factor) : n.type === "duration" ? n.duration_s === void 0 || B(n.duration_s) : n.type === "et"));
}
function ds(e) {
	let t;
	return t = e.kind === "emitter" ? {
		type: lo,
		version: G,
		emitter: e.value
	} : e.kind === "cutout" ? {
		type: uo,
		version: G,
		cutout: e.value
	} : e.kind === "sequence" ? {
		type: es,
		version: G,
		sequence: e.value
	} : e.kind === "schedule" ? {
		type: ts,
		version: G,
		schedule: e.value
	} : {
		type: ns,
		version: G,
		subarea: e.value
	}, JSON.stringify(t);
}
function ec(e) {
	try {
		let t = JSON.parse(e);
		return t.version === G ? t.type === lo && is(t.emitter) ? {
			kind: "emitter",
			value: M(t.emitter)
		} : t.type === uo && as(t.cutout) ? {
			kind: "cutout",
			value: M(t.cutout)
		} : t.type === es && ss(t.sequence) ? {
			kind: "sequence",
			value: M(t.sequence)
		} : t.type === ts && us(t.schedule) ? {
			kind: "schedule",
			value: M(t.schedule)
		} : t.type === ns && ls(t.subarea) ? {
			kind: "subarea",
			value: M(t.subarea)
		} : null : null;
	} catch {
		return null;
	}
}
function tc(e) {
	try {
		let t = JSON.parse(e);
		return t.version === G && (t.type === lo || t.type === uo || t.type === es || t.type === ts || t.type === ns);
	} catch {
		return !1;
	}
}
function nc(e, t) {
	if (e.kind === "zone") return e.zone_id === t ? null : e;
	let n = e.steps.map((e) => nc(e, t)).filter((e) => e !== null);
	return n.length === 0 ? null : {
		kind: e.kind,
		steps: n
	};
}
function rc(e) {
	return e.kind === "serial" || e.kind === "parallel";
}
function K(e, t) {
	return e.length === t.length && e.every((e, n) => e === t[n]);
}
function ic(e, t) {
	return e.length <= t.length && e.every((e, n) => e === t[n]);
}
function q(e) {
	return e.kind === "emitters" ? `emitters:${e.zoneId}` : e.kind === "cutouts" || e.kind === "subareas" ? `${e.kind}:${e.areaId}` : e.kind;
}
function ac(e, t, n) {
	let r = n === "after" ? t + 1 : t;
	return e < r ? r - 1 : r;
}
function J(e, t, n = {}) {
	return T`<input
    type=${n.type ?? "text"}
    class=${n.mono ? "mono" : ""}
    .value=${e ?? ""}
    placeholder=${n.placeholder ?? ""}
    ?disabled=${n.disabled ?? !1}
    @input=${(e) => t(e.target.value)}
  />`;
}
function Y(e, t, n, r = {}) {
	let i = t ? ea(e, t) : r.label ?? "";
	return T`<ha-entity-picker
    .hass=${e}
    .value=${t ?? ""}
    .includeDomains=${r.domains ?? co}
    .ariaLabel=${r.label ?? ""}
    title=${i}
    allow-custom-entity
    @value-changed=${(e) => n(e.detail.value || void 0)}
  ></ha-entity-picker>`;
}
async function oc(e) {
	await customElements.whenDefined("ha-entity-picker"), await e.updateComplete;
	let t = e.shadowRoot?.querySelector("ha-generic-picker");
	if (!t) return;
	await customElements.whenDefined("ha-generic-picker"), await t.updateComplete;
	let n = t.shadowRoot;
	if (n && !n.querySelector("style[data-irrigate-picker-popup]")) {
		let e = document.createElement("style");
		e.dataset.irrigatePickerPopup = "", e.textContent = "wa-popover { --body-width: min(560px, calc(100vw - 32px)) !important; }", n.appendChild(e);
	}
	let r = n?.querySelector("ha-picker-field");
	if (!r) return;
	await customElements.whenDefined("ha-picker-field"), await r.updateComplete;
	let i = r.shadowRoot;
	if (!i || i.querySelector("style[data-irrigate-picker-height]")) return;
	let a = document.createElement("style");
	a.dataset.irrigatePickerHeight = "", a.textContent = "ha-combo-box-item { --ha-combo-box-item-min-height: 36px !important; --ha-combo-box-item-two-line-min-height: 36px !important; }", i.appendChild(a);
}
function X(e, t, n = {}) {
	return T`<input
    type="number"
    .value=${e == null ? "" : String(e)}
    placeholder=${n.placeholder ?? ""}
    step=${n.step ?? "any"}
    min=${n.min ?? O}
    max=${n.max ?? O}
    ?disabled=${n.disabled ?? !1}
    @change=${(e) => t(un(e.target.value))}
  />`;
}
function sc(e, t, n = {}) {
	return X(e == null ? void 0 : e / 60, (e) => t(e === void 0 ? void 0 : e * 60), {
		min: 0,
		step: "any",
		...n
	});
}
function Z(e, t, n, r = {}) {
	return T`<select
    ?disabled=${r.disabled ?? !1}
    @change=${(e) => n(e.target.value)}
  >
    ${r.placeholder === void 0 ? O : T`<option value="" ?selected=${!e}>${r.placeholder}</option>`}
    ${t.map((t) => T`<option value=${t.value} ?selected=${e === t.value}>${t.label}</option>`)}
  </select>`;
}
function cc(e, t, n) {
	return T`<label class="check">
    <input
      type="checkbox"
      .checked=${e}
      @change=${(e) => t(e.target.checked)}
    />
    <span>${n}</span>
  </label>`;
}
function lc(e, t) {
	return T`<input
    type="color"
    .value=${e}
    @change=${(e) => t(e.target.value)}
  />`;
}
function Q(e, t, n, r = {}) {
	return T`<label class="field ${r.wide ? "wide" : ""}">
    <span class="label">${e}</span>
    ${t}
    ${n ? T`<span class="hint">${n}</span>` : O}
  </label>`;
}
function uc() {
	return E`<svg
    width="14"
    height="14"
    viewBox="0 0 16 16"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M5.5 3.5L11.5 8L5.5 12.5Z" />
  </svg>`;
}
function dc() {
	return E`<svg
    width="10"
    height="14"
    viewBox="0 0 10 14"
    fill="currentColor"
    aria-hidden="true"
  >
    <circle cx="3" cy="2.5" r="1.1" />
    <circle cx="7" cy="2.5" r="1.1" />
    <circle cx="3" cy="7" r="1.1" />
    <circle cx="7" cy="7" r="1.1" />
    <circle cx="3" cy="11.5" r="1.1" />
    <circle cx="7" cy="11.5" r="1.1" />
  </svg>`;
}
function $(e, t, n, r) {
	return T`<div class="card-title">
    ${r ?? O}
    <span class="collapse-caret" aria-hidden="true">${uc()}</span>
    <div class="card-title-body">
      <div class="card-title-row">${e}${t}</div>
      <span class="collapsed-summary">${n}</span>
    </div>
  </div>`;
}
var el = class extends j {
	constructor(...e) {
		super(...e), this.hass = null, this.config = null, this.loading = !0, this.saving = !1, this.dirty = !1, this.error = null, this.status = null, this.warnings = [], this.entryId = null, this.tab = "areas", this.plan = null, this.previewSeq = "", this.previewMode = "scale", this.previewScale = 1, this.previewDurationMin = 10, this.previewLoading = !1, this.previewError = null, this.runtimeStatus = null, this.runtimeHistory = [], this.runtimeError = null, this.runtimeAction = null, this.runDialogZoneId = null, this.runDialogMode = "manual", this.runDialogError = null, this.loadStarted = !1, this.runtimePollTimer = null, this.historyLoaded = !1, this.manualMinutes = {}, this.collapsed = /* @__PURE__ */ new Set(), this.hiddenSchematicKinds = /* @__PURE__ */ new Set(), this.clipboardItem = null, this.dragStep = null, this.dropTarget = null, this.reorderDrag = null, this.reorderDropTarget = null, this.layoutViews = {}, this.layoutPanDrag = null;
	}
	connectedCallback() {
		super.connectedCallback(), this.maybeLoad(), this.loadStarted && (this.refreshRuntime(), this.scheduleRuntimePoll(1e3));
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this.runtimePollTimer !== null && (window.clearTimeout(this.runtimePollTimer), this.runtimePollTimer = null);
	}
	willUpdate() {
		this.maybeLoad();
	}
	updated() {
		this.syncEntityPickerHeights(), this.syncRunDialog();
	}
	syncRunDialog() {
		if (this.runDialogZoneId === null) return;
		let e = this.renderRoot.querySelector("dialog.run-dialog");
		if (e && !e.open) {
			e.showModal();
			let t = e.querySelector("input[type=number]");
			t?.focus(), t?.select();
		}
	}
	syncEntityPickerHeights() {
		for (let e of this.renderRoot.querySelectorAll("ha-entity-picker")) oc(e);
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
			this.entryId = e.entry_id, this.config = e.config, this.warnings = e.warnings ?? [], this.dirty = !1, this.status = null, this.plan = null, this.previewError = null, this.layoutViews = {}, this.layoutPanDrag = null, this.initializeCollapsedLists(), this.ensurePreviewSequence(), this.runtimeHistory = [], this.historyLoaded = !1, this.runtimeError = null, this.closeRunDialog(), this.refreshRuntime(), this.scheduleRuntimePoll(1e3);
		} catch (e) {
			this.error = W(e);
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
				this.config = e.config, this.warnings = e.warnings ?? [], this.dirty = !1, this.status = "Configuration saved", this.ensurePreviewSequence(), this.refreshRuntime();
			} catch (e) {
				this.error = W(e);
			} finally {
				this.saving = !1;
			}
		}
	}
	scheduleRuntimePoll(e) {
		this.runtimePollTimer !== null && (window.clearTimeout(this.runtimePollTimer), this.runtimePollTimer = null), this.isConnected && this.hass && (this.runtimePollTimer = window.setTimeout(async () => {
			this.runtimePollTimer = null, await this.refreshRuntime(), this.scheduleRuntimePoll(this.runtimeStatus?.active_runs.length ? 1e3 : 5e3);
		}, e));
	}
	async refreshRuntime() {
		if (this.hass && typeof this.hass.callWS == "function") try {
			let e = await this.callWS({
				type: "irrigate/runtime/status",
				entry_id: this.entryId ?? void 0
			}), t = this.runtimeStatus, n = new Set((t?.active_runs ?? []).map((e) => e.run_id)), r = new Set(e.active_runs.map((e) => e.run_id)), i = n.size !== r.size || !this.historyLoaded;
			for (let e of r) n.has(e) || (i = !0);
			for (let e of n) r.has(e) || (i = !0);
			if (t) for (let n of e.active_runs) {
				let e = t.active_runs.find((e) => e.run_id === n.run_id);
				e && e.state !== n.state && (i = !0);
			}
			this.runtimeStatus = e, i && this.refreshHistory();
		} catch (e) {
			console.debug("Irrigate runtime status poll failed", e);
		}
	}
	async refreshHistory() {
		if (this.hass && typeof this.hass.callWS == "function") try {
			let e = (await this.callWS({
				type: "irrigate/runtime/history",
				entry_id: this.entryId ?? void 0,
				limit: 50
			})).runs ?? [], t = new Set(this.runtimeHistory.map((e) => e.run_id));
			if (this.historyLoaded) for (let n of e) t.has(n.run_id) || this.collapsed.delete(`history:${n.run_id}`);
			else {
				if (e.length > ei) for (let t of e) this.collapsed.add(`history:${t.run_id}`);
				this.historyLoaded = !0;
			}
			this.runtimeHistory = e;
		} catch (e) {
			console.debug("Irrigate run history fetch failed", e);
		}
	}
	async controlRun(e, t) {
		let n = `${e}:${t ?? "all"}`;
		if (!this.runtimeAction) {
			this.runtimeAction = n, this.runtimeError = null;
			try {
				await this.callWS({
					type: `irrigate/runtime/${e}`,
					entry_id: this.entryId ?? void 0,
					run_id: t
				}), this.status = e === "pause" ? "Paused run. All zone valves were closed." : e === "resume" ? "Resumed run with the remaining durations." : "Cancelled run and closed all valves.", await this.refreshRuntime(), await this.refreshHistory();
			} catch (e) {
				this.runtimeError = W(e);
			} finally {
				this.runtimeAction = null;
			}
		}
	}
	async startSequenceRun(e) {
		if (this.dirty) {
			this.runtimeError = "Save configuration changes before starting a run.";
			return;
		}
		let t = `start_sequence:${e}`;
		if (!this.runtimeAction) {
			this.runtimeAction = t, this.runtimeError = null;
			try {
				let t = await this.callWS({
					type: "irrigate/runtime/start_sequence",
					entry_id: this.entryId ?? void 0,
					sequence_id: e
				}), n = t.run.sequence_name || e, r = t.warnings?.length ?? 0;
				this.status = `Started ${n}${r ? ` (${r} warning${r === 1 ? "" : "s"})` : ""}`, await this.refreshRuntime(), await this.refreshHistory();
			} catch (e) {
				this.runtimeError = W(e);
			} finally {
				this.runtimeAction = null;
			}
		}
	}
	manualMinutesFor(e) {
		let t = this.manualMinutes[e.id];
		return t !== void 0 && Number.isFinite(t) ? t : e.max_runtime_s !== void 0 && e.max_runtime_s !== null && e.max_runtime_s > 0 ? Math.max(.01, Math.min(5, Math.floor(e.max_runtime_s / 60 * 100) / 100)) : 5;
	}
	setManualMinutes(e, t) {
		let n = un(t);
		n !== void 0 && n > 0 && (this.manualMinutes[e] = n);
	}
	zoneRunWeather(e) {
		let t = this.runtimeStatus?.weather;
		return t ? t.zones[e.id] ?? null : null;
	}
	zoneRunError(e, t) {
		if (this.dirty) return "Save configuration changes before starting a run.";
		if (e.allow_manual === !1) return "Manual runs are disabled for this zone.";
		if (!e.entity_id) return "Assign a valve entity before starting a run.";
		if (this.runtimeAction !== null) return "Another run action is in progress.";
		if (this.runtimeStatus?.active_runs.some((t) => t.kind === "zone" && t.zone_id === e.id)) return "This zone already has an active manual run.";
		let n;
		if (t === "weather") {
			let t = this.runtimeStatus?.weather;
			if (!t) return "Weather calculation status has not loaded yet.";
			if (!t.available) return t.error ?? "Weather and ET calculations are unavailable.";
			let r = this.zoneRunWeather(e);
			if (!r) return "No weather calculation is available for this zone.";
			if (r.error) return r.error;
			if (r.duration_s === null) return "Weather runtime could not be calculated for this zone.";
			if ((n = r.duration_s) <= 1e-6) return "No irrigation is needed with the current weather and rainfall.";
		} else {
			let t = this.manualMinutesFor(e);
			if (n = Math.round(t * 60 * 1e3) / 1e3, !Number.isFinite(n) || n <= 0) return "Enter a duration greater than zero.";
		}
		return e.max_runtime_s !== void 0 && e.max_runtime_s !== null && n > e.max_runtime_s + 1e-6 ? `Duration exceeds the zone maximum of ${I(e.max_runtime_s)}.` : null;
	}
	manualRunError(e) {
		return this.zoneRunError(e, "manual");
	}
	openRunDialog(e) {
		this.runDialogError = null, this.runDialogMode = "manual", this.runDialogZoneId = e.id;
	}
	closeRunDialog() {
		let e = this.renderRoot.querySelector("dialog.run-dialog");
		e?.open && e.close(), this.runDialogZoneId = null, this.runDialogError = null;
	}
	submitZoneRun(e) {
		let t = this.zoneRunError(e, this.runDialogMode);
		if (t) {
			this.runDialogError = t;
			return;
		}
		let n = this.runDialogMode;
		this.closeRunDialog(), this.startZoneRun(e, n);
	}
	async startZoneRun(e, t = "manual") {
		let n = this.zoneRunError(e, t);
		if (n) {
			this.runtimeError = n;
			return;
		}
		let r = `start_zone:${e.id}`, i = {
			type: "irrigate/runtime/start_zone",
			entry_id: this.entryId ?? void 0,
			zone_id: e.id
		};
		if (t === "weather") i.use_weather = !0;
		else {
			let t = this.manualMinutesFor(e);
			i.duration_s = Math.round(t * 60 * 1e3) / 1e3;
		}
		this.runtimeAction = r, this.runtimeError = null;
		try {
			let t = await this.callWS(i), n = t.run.zone_name || e.name || e.id, r = t.warnings?.length ?? 0;
			this.status = `Started ${n}${r ? ` (${r} warning${r === 1 ? "" : "s"})` : ""}`, await this.refreshRuntime(), await this.refreshHistory();
		} catch (e) {
			this.runtimeError = W(e);
		} finally {
			this.runtimeAction = null;
		}
	}
	ensurePreviewSequence() {
		let e = this.config?.sequences ?? [];
		e.some((e) => e.id === this.previewSeq) || (this.previewSeq = e[0]?.id ?? "");
	}
	mutate(e) {
		if (!this.config) return;
		let t = M(this.config);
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
	initializeCollapsedLists() {
		this.collapsed.clear();
		let e = this.config;
		if (!e) return;
		let t = (e, t) => {
			e.length <= ei || e.forEach((e, n) => this.collapsed.add(t(e, n)));
		};
		t(e.zones, (e) => `zone:${e.id}`);
		for (let n of e.zones) t(n.emitters ?? [], (e, t) => `emitter:${n.id}:${t}`);
		t(e.areas, (e) => `area:${e.id}`);
		for (let n of e.areas) t(n.subareas ?? [], (e, t) => `subarea:${n.id}:${t}`), t(n.cutouts ?? [], (e, t) => `cutout:${n.id}:${t}`);
		t(e.controllers, (e) => `controller:${e.id}`), t(e.sequences, (e) => `sequence:${e.id}`), t(e.schedules, (e) => `schedule:${e.id}`), t(e.hydraulics.nodes ?? [], (e) => `node:${e.id}`), t(e.hydraulics.edges ?? [], (e, t) => `edge:${e.from}:${e.to}:${t}`);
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
	subareaCollapseKeys(e) {
		return (e.subareas ?? []).map((t, n) => `subarea:${e.id}:${n}`);
	}
	areaCollapseKeys() {
		return (this.config?.areas ?? []).flatMap((e) => [
			`area:${e.id}`,
			...this.subareaCollapseKeys(e),
			...this.cutoutCollapseKeys(e)
		]);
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
	toggleSectionCollapsed(e) {
		this.collapsed.has(e) ? this.collapsed.delete(e) : this.collapsed.add(e), this.requestUpdate();
	}
	toggleSchematicKind(e) {
		this.hiddenSchematicKinds.has(e) ? this.hiddenSchematicKinds.delete(e) : this.hiddenSchematicKinds.add(e), this.requestUpdate();
	}
	renderSectionCollapseButton(e, t, n = !1) {
		let r = this.collapsed.has(e), i = `${r ? "Expand" : "Collapse"} ${t}`;
		return T`<button
      class="small icon-button disclosure-toggle"
      ?disabled=${n}
      title=${i}
      aria-label=${i}
      aria-expanded=${!r}
      @click=${() => this.toggleSectionCollapsed(e)}
    >
      ${uc()}
    </button>`;
	}
	renderActionButton(e, t, n, r = {}) {
		let i = ["small", "icon-button"];
		return r.primary && i.push("primary"), r.danger && i.push("danger"), T`<button
      class=${i.join(" ")}
      ?disabled=${r.disabled === !0}
      title=${r.tooltip ?? t}
      aria-label=${t}
      @click=${(e) => {
			e.preventDefault(), e.stopPropagation(), n();
		}}
    >
      ${e === "add" ? E`<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
    </svg>` : e === "copy" ? E`<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z" />
    </svg>` : e === "cut" ? E`<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M9.64 7.64c.23-.5.36-1.05.36-1.64 0-2.21-1.79-4-4-4S2 3.79 2 6s1.79 4 4 4c.59 0 1.14-.13 1.64-.36L10 12l-2.36 2.36C7.14 14.13 6.59 14 6 14c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4c0-.59-.13-1.14-.36-1.64L12 14l7 7h3v-1L9.64 7.64zM6 8c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm0 12c-1.1 0-2-.89-2-2s.9-2 2-2 2 .89 2 2-.9 2-2 2zm6-7.5c-.28 0-.5-.22-.5-.5s.22-.5.5-.5.5.22.5.5-.22.5-.5.5zM19 3l-6 6 2 2 7-7V3z" />
    </svg>` : e === "delete" ? E`<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
    </svg>` : e === "play" ? E`<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5v14l11-7z" />
    </svg>` : E`<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M19 2h-4.18C14.4.84 13.3 0 12 0S9.6.84 9.18 2H5c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm7 16H5V4h2v3h10V4h2v14z" />
  </svg>`}
    </button>`;
	}
	renderTextActionButton(e, t, n, r = {}) {
		return T`<button
      class="small"
      ?disabled=${r.disabled === !0}
      title=${t}
      aria-label=${t}
      @click=${(e) => {
			e.preventDefault(), e.stopPropagation(), n();
		}}
    >
      ${e}
    </button>`;
	}
	renderStepDragHandle(e, t) {
		return T`<span
      class="drag-handle"
      draggable="true"
      title="Drag to reorder"
      aria-label="Drag to reorder"
      @dragstart=${(n) => this.startStepDrag(n, e, t)}
      @dragend=${() => this.endStepDrag()}
    >
      ${dc()}
    </span>`;
	}
	stepDragClasses(e, t) {
		let n = [];
		this.dragStep?.sequenceId === e && K(this.dragStep.path, t) && n.push("dragging");
		let r = this.dropTarget;
		return r?.sequenceId === e && K(r.path, t) && n.push(r.position === "inside" ? "drop-inside" : `drop-${r.position}`), n.join(" ");
	}
	updateDropTarget(e) {
		let t = this.dropTarget;
		(t || e) && (t && e && t.sequenceId === e.sequenceId && t.position === e.position && K(t.path, e.path) || (this.dropTarget = e, this.requestUpdate()));
	}
	isValidStepDrop(e, t, n) {
		let r = this.dragStep;
		return !r || r.sequenceId !== e ? !1 : n === "inside" ? !K(r.path, t) && !ic(r.path, t) : !K(r.path, t) && !ic(r.path, t) && !ic(t, r.path);
	}
	startStepDrag(e, t, n) {
		this.dragStep = {
			sequenceId: t,
			path: [...n]
		}, this.updateDropTarget(null);
		let r = e.currentTarget.closest(".step-leaf, .step-group");
		e.dataTransfer && (e.dataTransfer.effectAllowed = "move", e.dataTransfer.setData("text/plain", JSON.stringify({
			type: "irrigate.step",
			sequenceId: t,
			path: n
		})), r && e.dataTransfer.setDragImage(r, 16, 16)), this.requestUpdate();
	}
	endStepDrag() {
		(this.dragStep || this.dropTarget) && (this.dragStep = null, this.dropTarget = null, this.requestUpdate());
	}
	handleLeafDragOver(e, t, n) {
		if (!this.dragStep) return;
		e.stopPropagation();
		let r = e.currentTarget.getBoundingClientRect(), i = e.clientY < r.top + r.height / 2 ? "before" : "after";
		this.isValidStepDrop(t, n, i) ? (e.preventDefault(), e.dataTransfer && (e.dataTransfer.dropEffect = "move"), this.updateDropTarget({
			sequenceId: t,
			path: [...n],
			position: i
		})) : this.updateDropTarget(null);
	}
	handleLeafDrop(e, t, n) {
		if (!this.dragStep) return;
		e.stopPropagation();
		let r = e.currentTarget.getBoundingClientRect(), i = e.clientY < r.top + r.height / 2 ? "before" : "after";
		this.finishStepDrop(e, t, n, i);
	}
	resolveGroupDragTarget(e, t) {
		let n = e.currentTarget, r = e.target?.closest?.(".step-group-head");
		if (t.length > 1 && r && r.closest(".step-group") === n) {
			let n = r.getBoundingClientRect();
			return {
				path: [...t],
				position: e.clientY < n.top + n.height / 2 ? "before" : "after"
			};
		}
		return {
			path: [...t],
			position: "inside"
		};
	}
	handleGroupDragOver(e, t, n) {
		if (!this.dragStep) return;
		e.stopPropagation();
		let r = this.resolveGroupDragTarget(e, n);
		this.isValidStepDrop(t, r.path, r.position) ? (e.preventDefault(), e.dataTransfer && (e.dataTransfer.dropEffect = "move"), this.updateDropTarget({
			sequenceId: t,
			...r
		})) : this.updateDropTarget(null);
	}
	handleGroupDrop(e, t, n) {
		if (!this.dragStep) return;
		e.stopPropagation();
		let r = this.resolveGroupDragTarget(e, n);
		this.finishStepDrop(e, t, r.path, r.position);
	}
	finishStepDrop(e, t, n, r) {
		e.preventDefault();
		let i = this.dragStep, a = this.isValidStepDrop(t, n, r);
		this.dragStep = null, this.dropTarget = null, !i || !a || this.moveStep(i, t, n, r), this.requestUpdate();
	}
	moveStep(e, t, n, r) {
		e.sequenceId === t && this.mutate((t) => {
			let i = t.sequences.find((t) => t.id === e.sequenceId);
			if (!i) return;
			let a = e.path[e.path.length - 1];
			if (typeof a != "number") return;
			let o = P(i, e.path.slice(0, -2)), s, c;
			if (!o || !rc(o) || a < 0 || a >= o.steps.length || (r === "inside" ? s = P(i, n) : (s = P(i, n.slice(0, -2)), c = P(i, n)), !s || !rc(s) || r !== "inside" && !c)) return;
			let [l] = o.steps.splice(a, 1);
			if (!l) return;
			if (r === "inside") s.steps.push(l);
			else {
				let e = s.steps.indexOf(c);
				if (e < 0) return;
				s.steps.splice(r === "after" ? e + 1 : e, 0, l);
			}
			let u = (e, t) => (e.steps = e.steps.filter((e) => e.kind === "zone" || u(e, !1)), t || e.steps.length > 0);
			rc(i.root) && u(i.root, !0);
		});
	}
	renderReorderHandle(e, t) {
		return T`<span
      class="drag-handle reorder-handle"
      draggable="true"
      title="Drag to reorder"
      aria-label="Drag to reorder"
      @click=${(e) => {
			e.preventDefault(), e.stopPropagation();
		}}
      @dragstart=${(n) => this.startReorderDrag(n, e, t)}
      @dragend=${() => this.endReorderDrag()}
    >
      ${dc()}
    </span>`;
	}
	reorderClasses(e, t) {
		let n = q(e), r = [];
		this.reorderDrag && q(this.reorderDrag.list) === n && this.reorderDrag.index === t && r.push("dragging");
		let i = this.reorderDropTarget;
		return i && q(i.list) === n && i.index === t && r.push(`drop-${i.position}`), r.join(" ");
	}
	updateReorderDropTarget(e) {
		let t = this.reorderDropTarget;
		(t || e) && (t && e && q(t.list) === q(e.list) && t.index === e.index && t.position === e.position || (this.reorderDropTarget = e, this.requestUpdate()));
	}
	startReorderDrag(e, t, n) {
		e.stopPropagation(), this.reorderDrag = {
			list: { ...t },
			index: n
		}, this.updateReorderDropTarget(null);
		let r = e.currentTarget.closest(".card, .subcard");
		e.dataTransfer && (e.dataTransfer.effectAllowed = "move", e.dataTransfer.setData("text/plain", JSON.stringify({
			type: "irrigate.reorder",
			list: t,
			index: n
		})), r && e.dataTransfer.setDragImage(r, 16, 16)), this.requestUpdate();
	}
	endReorderDrag() {
		(this.reorderDrag || this.reorderDropTarget) && (this.reorderDrag = null, this.reorderDropTarget = null, this.requestUpdate());
	}
	resolveReorderDropPosition(e, t) {
		let n = (t.querySelector(":scope > summary") ?? t).getBoundingClientRect();
		return e.clientY < n.top + n.height / 2 ? "before" : "after";
	}
	isValidReorderDrop(e, t, n) {
		let r = this.reorderDrag;
		return !r || q(r.list) !== q(e) || r.index === t ? !1 : ac(r.index, t, n) !== r.index;
	}
	handleReorderDragOver(e, t, n) {
		if (!this.reorderDrag || q(this.reorderDrag.list) !== q(t)) return;
		e.stopPropagation();
		let r = this.resolveReorderDropPosition(e, e.currentTarget);
		this.isValidReorderDrop(t, n, r) ? (e.preventDefault(), e.dataTransfer && (e.dataTransfer.dropEffect = "move"), this.updateReorderDropTarget({
			list: { ...t },
			index: n,
			position: r
		})) : this.updateReorderDropTarget(null);
	}
	handleReorderDrop(e, t, n) {
		if (!this.reorderDrag || q(this.reorderDrag.list) !== q(t)) return;
		e.stopPropagation();
		let r = this.reorderDrag, i = this.resolveReorderDropPosition(e, e.currentTarget), a = ac(r.index, n, i), o = this.isValidReorderDrop(t, n, i);
		this.reorderDrag = null, this.reorderDropTarget = null, o && (e.preventDefault(), this.moveListedItem(r.list, r.index, a)), this.requestUpdate();
	}
	reindexCollapsed(e, t, n) {
		if (t === n || this.collapsed.size === 0) return;
		let r = /* @__PURE__ */ new Set();
		for (let i of this.collapsed) {
			if (!i.startsWith(e)) {
				r.add(i);
				continue;
			}
			let a = Number(i.slice(e.length));
			if (!Number.isInteger(a)) {
				r.add(i);
				continue;
			}
			let o = a;
			t < n ? a === t ? o = n : a > t && a <= n && (o = a - 1) : a === t ? o = n : a >= n && a < t && (o = a + 1), r.add(`${e}${o}`);
		}
		this.collapsed = r;
	}
	moveListedItem(e, t, n) {
		t !== n && (e.kind === "emitters" ? this.reindexCollapsed(`emitter:${e.zoneId}:`, t, n) : e.kind === "cutouts" ? this.reindexCollapsed(`cutout:${e.areaId}:`, t, n) : e.kind === "subareas" && this.reindexCollapsed(`subarea:${e.areaId}:`, t, n), this.mutate((r) => {
			let i;
			if (!(i = e.kind === "zones" ? r.zones : e.kind === "emitters" ? r.zones.find((t) => t.id === e.zoneId)?.emitters : e.kind === "areas" ? r.areas : e.kind === "cutouts" ? r.areas.find((t) => t.id === e.areaId)?.cutouts : e.kind === "subareas" ? r.areas.find((t) => t.id === e.areaId)?.subareas : r.schedules) || t < 0 || t >= i.length || n < 0 || n >= i.length) return;
			let [a] = i.splice(t, 1);
			a !== void 0 && i.splice(n, 0, a);
		}));
	}
	renderCollapseAllButton(e, t = "all") {
		let n = this.allCollapsed(e), r = `${n ? "Expand all" : "Collapse all"} ${t}`, i = n ? E`<svg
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
        </svg>` : E`<svg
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
		return T`<button
      class="small icon-button"
      ?disabled=${e.length === 0}
      title=${r}
      aria-label=${r}
      @click=${() => this.toggleAllCollapsed(e)}
    >
      ${i}
    </button>`;
	}
	selectTab(e) {
		this.layoutPanDrag = null, this.tab = e, e === "preview" && (this.refreshRuntime(), this.refreshHistory()), e === "preview" && this.config && this.previewSeq && !this.plan && !this.previewLoading && this.runPreview();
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
					},
					weather: e.weather ?? nr()
				});
			}), this.layoutViews = {}, this.layoutPanDrag = null, this.initializeCollapsedLists(), this.ensurePreviewSequence(), this.status = "Imported; review and Save to validate";
		} catch (e) {
			this.error = `Import failed: ${W(e)}`;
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
				this.plan = null, this.previewError = W(e);
			} finally {
				this.previewLoading = !1;
			}
		}
	}
	addZone() {
		this.mutate((e) => {
			e.zones.push({
				id: N("zone", e.zones.map((e) => e.id)),
				name: `Zone ${e.zones.length + 1}`,
				entity_id: "",
				allow_manual: !0,
				emitters: []
			});
		});
		let e = this.config?.zones ?? [], t = e[e.length - 1];
		t && this.collapsed.delete(`zone:${t.id}`);
	}
	removeZone(e) {
		let t = this.config?.zones[e];
		t && window.confirm(`Delete zone "${t.name || t.id}" and remove it from sequences?`) && (this.mutate((n) => {
			let r = t.id;
			n.zones.splice(e, 1);
			let i = [];
			for (let e of n.sequences) {
				let t = nc(e.root, r);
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
			if (!n) return;
			let r = t.areas ?? [], i = (n.emitters ?? []).map((e) => e.area_id).find((e) => e && r.some((t) => t.id === e)), a = r.find((e) => e.id === i) ?? (r.length === 1 ? r[0] : void 0), o = rr(a ? z(a.shape) : [0, 0]);
			a && (o.area_id = a.id), n.emitters = n.emitters ?? [], n.emitters.push(o), delete n.flow_lpm;
		});
		let t = (this.config?.zones[e]?.emitters ?? []).length - 1, n = this.config?.zones[e]?.id;
		n && t >= 0 && this.collapsed.delete(`emitter:${n}:${t}`);
	}
	async writeClipboardItem(e) {
		this.clipboardItem = M(e);
		try {
			await navigator.clipboard?.writeText(ds(e));
		} catch {}
	}
	async readClipboardItem() {
		try {
			let e = await navigator.clipboard?.readText();
			if (e) {
				let t = ec(e);
				if (t) return t;
				if (tc(e)) return null;
			}
		} catch {}
		return this.clipboardItem ? M(this.clipboardItem) : null;
	}
	copyEmitter(e, t) {
		let n = this.config?.zones[e]?.emitters?.[t];
		n && (this.writeClipboardItem({
			kind: "emitter",
			value: M(n)
		}), this.status = "Emitter copied to clipboard");
	}
	cutEmitter(e, t) {
		let n = this.config?.zones[e], r = n?.emitters?.[t];
		if (!n || !r) return;
		let i = M(r);
		this.mutate((n) => {
			let r = n.zones[e];
			r && (r.emitters?.splice(t, 1), delete r.flow_lpm);
		}), this.writeClipboardItem({
			kind: "emitter",
			value: i
		}), this.status = "Emitter cut to clipboard";
	}
	async pasteEmitter(e) {
		let t = this.config?.zones[e];
		if (!t) return;
		let n = t.id, r = t.name || t.id;
		this.error = null;
		let i = await this.readClipboardItem();
		if (!i || i.kind !== "emitter") {
			this.status = null, this.error = "Clipboard does not contain an Irrigate emitter";
			return;
		}
		let a = -1;
		this.mutate((e) => {
			let t = e.zones.find((e) => e.id === n);
			t && (t.emitters = t.emitters ?? [], a = t.emitters.length, t.emitters.push(M(i.value)), delete t.flow_lpm);
		}), a < 0 || (this.collapsed.delete(`emitter:${n}:${a}`), this.status = `Emitter pasted into ${r}`);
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
			if (!i) return;
			let a = i.position;
			delete i.radius, delete i.sweep_deg, delete i.azimuth_deg, delete i.width, delete i.length, delete i.rotation_deg, n === "sector" ? (i.type = "sector", i.position = a ? [...a] : [0, 0], i.radius = 3, i.sweep_deg = 360, i.azimuth_deg = 0) : n === "rect" ? (i.type = "rect", i.position = a ? [...a] : [0, 0], i.width = 2, i.length = 2, i.rotation_deg = 0) : (i.type = "drip", i.position = a ? [...a] : [0, 0]);
		});
	}
	addArea() {
		this.mutate((e) => {
			e.areas.push({
				id: N("area", e.areas.map((e) => e.id)),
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
		let e = this.config?.areas ?? [], t = e[e.length - 1];
		t && this.collapsed.delete(`area:${t.id}`);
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
			r && (r.shape = F(t));
		});
	}
	addSubarea(e) {
		this.mutate((t) => {
			let n = t.areas[e];
			n && (n.subareas = n.subareas ?? [], n.subareas.push(ir(z(n.shape))));
		});
		let t = this.config?.areas[e], n = (t?.subareas?.length ?? 0) - 1;
		t && n >= 0 && this.collapsed.delete(`subarea:${t.id}:${n}`);
	}
	removeSubarea(e, t) {
		this.mutate((n) => {
			n.areas[e]?.subareas?.splice(t, 1);
		});
	}
	setSubareaShapeType(e, t, n) {
		this.mutate((r) => {
			let i = r.areas[e], a = i?.subareas?.[t];
			i && a && (a.shape = F(n, z(i.shape)));
		});
	}
	copySubarea(e, t) {
		let n = this.config?.areas[e]?.subareas?.[t];
		n && (this.writeClipboardItem({
			kind: "subarea",
			value: M(n)
		}), this.status = "Subarea copied to clipboard");
	}
	cutSubarea(e, t) {
		let n = this.config?.areas[e]?.subareas?.[t];
		if (!n) return;
		let r = M(n);
		this.mutate((n) => {
			n.areas[e]?.subareas?.splice(t, 1);
		}), this.writeClipboardItem({
			kind: "subarea",
			value: r
		}), this.status = "Subarea cut to clipboard";
	}
	async pasteSubarea(e) {
		let t = this.config?.areas[e];
		if (!t) return;
		let n = t.id, r = t.name || t.id;
		this.error = null;
		let i = await this.readClipboardItem();
		if (!i || i.kind !== "subarea") {
			this.status = null, this.error = "Clipboard does not contain an Irrigate subarea";
			return;
		}
		let a = -1;
		this.mutate((e) => {
			let t = e.areas.find((e) => e.id === n);
			t && (t.subareas = t.subareas ?? [], a = t.subareas.length, t.subareas.push(M(i.value)));
		}), a < 0 || (this.collapsed.delete(`subarea:${n}:${a}`), this.status = `Subarea pasted into ${r}`);
	}
	addCutout(e) {
		this.mutate((t) => {
			let n = t.areas[e];
			n && (n.cutouts = n.cutouts ?? [], n.cutouts.push(F("rect", z(n.shape))));
		});
		let t = this.config?.areas[e], n = (t?.cutouts?.length ?? 0) - 1;
		t && n >= 0 && this.collapsed.delete(`cutout:${t.id}:${n}`);
	}
	copyCutout(e, t) {
		let n = this.config?.areas[e]?.cutouts?.[t];
		n && (this.writeClipboardItem({
			kind: "cutout",
			value: M(n)
		}), this.status = "Cutout copied to clipboard");
	}
	cutCutout(e, t) {
		let n = this.config?.areas[e], r = n?.cutouts?.[t];
		if (!n || !r) return;
		let i = M(r);
		this.mutate((n) => {
			n.areas[e]?.cutouts?.splice(t, 1);
		}), this.writeClipboardItem({
			kind: "cutout",
			value: i
		}), this.status = "Cutout cut to clipboard";
	}
	async pasteCutout(e) {
		let t = this.config?.areas[e];
		if (!t) return;
		let n = t.id, r = t.name || t.id;
		this.error = null;
		let i = await this.readClipboardItem();
		if (!i || i.kind !== "cutout") {
			this.status = null, this.error = "Clipboard does not contain an Irrigate cutout";
			return;
		}
		let a = -1;
		this.mutate((e) => {
			let t = e.areas.find((e) => e.id === n);
			t && (t.cutouts = t.cutouts ?? [], a = t.cutouts.length, t.cutouts.push(M(i.value)));
		}), a < 0 || (this.collapsed.delete(`cutout:${n}:${a}`), this.status = `Cutout pasted into ${r}`);
	}
	removeCutout(e, t) {
		this.mutate((n) => {
			n.areas[e]?.cutouts?.splice(t, 1);
		});
	}
	setCutoutShapeType(e, t, n) {
		this.mutate((r) => {
			let i = r.areas[e];
			i?.cutouts?.[t] && (i.cutouts[t] = F(n, z(i.shape)));
		});
	}
	createController() {
		this.mutate((e) => {
			e.controllers.push({
				id: N("controller", e.controllers.map((e) => e.id)),
				name: `Controller ${e.controllers.length + 1}`,
				max_parallel_zones: 1,
				preamble_s: 0,
				postamble_s: 0,
				inter_zone_delay_s: 0
			});
		});
		let e = this.config?.controllers ?? [], t = e[e.length - 1];
		t && this.collapsed.delete(`controller:${t.id}`);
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
				id: N("sequence", e.sequences.map((e) => e.id)),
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
		}), this.collapsed.delete(`sequence:${e.id}`), this.previewSeq ||= e.id);
	}
	removeSequence(e) {
		let t = this.config?.sequences[e];
		t && window.confirm(`Delete sequence "${t.name || t.id}" and its schedules?`) && (this.mutate((n) => {
			let r = t.id;
			n.sequences.splice(e, 1), n.schedules = n.schedules.filter((e) => e.sequence_id !== r);
		}), this.ensurePreviewSequence());
	}
	copySequence(e) {
		let t = this.config?.sequences[e];
		t && (this.writeClipboardItem({
			kind: "sequence",
			value: M(t)
		}), this.status = "Sequence copied to clipboard");
	}
	cutSequence(e) {
		let t = this.config?.sequences[e];
		if (!t) return;
		let n = M(t);
		this.mutate((e) => {
			e.sequences = e.sequences.filter((e) => e.id !== t.id), e.schedules = e.schedules.filter((e) => e.sequence_id !== t.id);
		}), this.writeClipboardItem({
			kind: "sequence",
			value: n
		}), this.status = "Sequence cut to clipboard", this.ensurePreviewSequence();
	}
	async pasteSequence() {
		let e = this.config;
		if (!e) return;
		this.error = null;
		let t = await this.readClipboardItem();
		if (!t || t.kind !== "sequence") {
			this.status = null, this.error = "Clipboard does not contain an Irrigate sequence";
			return;
		}
		let n = new Set(e.zones.map((e) => e.id)), r = /* @__PURE__ */ new Set(), i = (e) => {
			e.kind === "zone" ? n.has(e.zone_id) || r.add(e.zone_id) : e.steps.forEach(i);
		};
		i(t.value.root);
		let a = M(t.value.root);
		for (let e of r) {
			let t = nc(a, e);
			if (!t) {
				this.status = null, this.error = "Sequence references zones that are not in this configuration";
				return;
			}
			a = t;
		}
		let o = "";
		this.mutate((e) => {
			let n = N("sequence", e.sequences.map((e) => e.id));
			e.sequences.push({
				id: n,
				name: t.value.name,
				root: M(a)
			}), o = n;
		}), o && (this.collapsed.delete(`sequence:${o}`), this.previewSeq ||= o, this.status = "Sequence pasted");
	}
	addStep(e, t, n) {
		let r = this.config;
		r && r.zones.length !== 0 && this.mutate((r) => {
			let i = P(r.sequences[e], t);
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
			let r = t.slice(0, -2), i = t[t.length - 1], a = P(n.sequences[e], r);
			!a || !Array.isArray(a.steps) || typeof i != "number" || a.steps.length <= 1 || a.steps.splice(i, 1);
		});
	}
	addSchedule() {
		let e = function(e) {
			if (e.sequences.length !== 0) return {
				id: N("schedule", e.schedules.map((e) => e.id)),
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
		e && (this.mutate((t) => {
			t.schedules.push(e);
		}), this.collapsed.delete(`schedule:${e.id}`));
	}
	copySchedule(e) {
		let t = this.config?.schedules[e];
		t && (this.writeClipboardItem({
			kind: "schedule",
			value: M(t)
		}), this.status = "Schedule copied to clipboard");
	}
	cutSchedule(e) {
		let t = this.config?.schedules[e];
		if (!t) return;
		let n = M(t);
		this.mutate((e) => {
			e.schedules = e.schedules.filter((e) => e.id !== t.id);
		}), this.writeClipboardItem({
			kind: "schedule",
			value: n
		}), this.status = "Schedule cut to clipboard";
	}
	async pasteSchedule() {
		let e = this.config;
		if (!e) return;
		this.error = null;
		let t = await this.readClipboardItem();
		if (!t || t.kind !== "schedule") {
			this.status = null, this.error = "Clipboard does not contain an Irrigate schedule";
			return;
		}
		let n = t.value.sequence_id;
		if (!e.sequences.some((e) => e.id === n)) {
			this.status = null, this.error = `Schedule references unknown sequence "${n}"`;
			return;
		}
		let r = "";
		this.mutate((e) => {
			let n = N("schedule", e.schedules.map((e) => e.id));
			e.schedules.push({
				...M(t.value),
				id: n
			}), r = n;
		}), r && (this.collapsed.delete(`schedule:${r}`), this.status = "Schedule pasted");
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
			} : t === "et" ? { type: "et" } : { type: "fixed" });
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
				id: N("node", e.hydraulics.nodes.map((e) => e.id)),
				name: `Node ${e.hydraulics.nodes.length + 1}`,
				kind: e.hydraulics.nodes.length === 0 ? "source" : "manifold"
			});
		});
		let e = this.config?.hydraulics.nodes ?? [], t = e[e.length - 1];
		t && this.collapsed.delete(`node:${t.id}`);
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
		if (!e) return;
		this.mutate((t) => {
			t.hydraulics.edges.push(e);
		});
		let t = this.config?.hydraulics.edges ?? [], n = t.length - 1, r = t[n];
		r && this.collapsed.delete(`edge:${r.from}:${r.to}:${n}`);
	}
	removeEdge(e) {
		this.mutate((t) => {
			t.hydraulics.edges.splice(e, 1);
		});
	}
	render() {
		return this.loading ? T`<div class="page"><div class="card empty">Loading Irrigate configuration…</div></div>` : this.config ? T`
      <div class="page">
        ${this.renderTopbar()}
        ${this.renderMessages()}
        ${this.renderRuntimeBanner()}
        <nav class="tabs">
          ${ti.map((e) => T`<button
              class="tab ${this.tab === e.id ? "active" : ""}"
              @click=${() => this.selectTab(e.id)}
            >
              ${e.label}
            </button>`)}
        </nav>
        <main>${this.renderActiveTab()}</main>
        ${this.renderZoneRunDialog()}
      </div>
    ` : T`<div class="page">
        <div class="card empty">
          <p>Could not load the configuration.</p>
          ${this.error ? T`<p class="error-text">${this.error}</p>` : O}
          <button class="primary" @click=${() => this.load()}>Retry</button>
        </div>
      </div>`;
	}
	renderZoneRunDialog() {
		let e = this.config?.zones.find((e) => e.id === this.runDialogZoneId);
		if (!e) return O;
		let t = this.manualMinutesFor(e), n = this.runDialogMode, r = this.runtimeStatus?.weather, i = this.zoneRunWeather(e), a = this.zoneRunError(e, n);
		return T`<dialog
      class="run-dialog"
      aria-label="Run ${e.name || e.id}"
      @close=${() => {
			this.runDialogZoneId !== null && (this.runDialogZoneId = null, this.runDialogError = null);
		}}
      @click=${(e) => {
			e.target === e.currentTarget && this.closeRunDialog();
		}}
    >
      <form
        class="dialog-body"
        @submit=${(t) => {
			t.preventDefault(), this.submitZoneRun(e);
		}}
      >
        <div>
          <h3>Run ${e.name || e.id}</h3>
          <p class="muted small">
            Ad-hoc run of this zone. Sequence durations are unchanged and nothing is saved to the
            configuration.
          </p>
        </div>
        <label class="field">
          <span class="label">Duration source</span>
          <select
            @change=${(e) => {
			this.runDialogMode = e.target.value === "weather" ? "weather" : "manual", this.runDialogError = null;
		}}
          >
            <option value="manual" ?selected=${n === "manual"}>Manual duration</option>
            <option value="weather" ?selected=${n === "weather"}>Weather / ET calculated</option>
          </select>
        </label>
        ${n === "manual" ? T`<label class="field">
              <span class="label">Duration (min)</span>
              <input
                type="number"
                required
                min="0.01"
                step="any"
                .value=${String(t)}
                @input=${(t) => {
			this.setManualMinutes(e.id, t.target.value), this.runDialogError = null;
		}}
              />
            </label>` : T`<div class="card small">
              ${i ? T`
                    <div class="runtime-meta">
                      <span>ET₀ ${L(r?.et0_mm, 2)} mm</span>
                      <span>Effective rain ${L(r?.effective_rain_mm, 2)} mm</span>
                      <span>Required ${L(i.required_mm, 2)} mm</span>
                      <span>Precipitation ${L(i.precip_mm_h, 2)} mm/h</span>
                      <span>Calculated runtime ${I(i.duration_s)}</span>
                    </div>
                    ${i.warning ? T`<div class="error-text small">${i.warning}</div>` : O}
                  ` : T`<span class="muted">No weather calculation is available for this zone.</span>`}
              ${r && !r.available && r.error ? T`<div class="error-text small">${r.error}</div>` : O}
              <span class="hint">Calculated from the saved weather configuration and current sensors.</span>
            </div>`}
        ${e.max_runtime_s !== void 0 && e.max_runtime_s !== null ? T`<span class="hint">Zone maximum runtime: ${I(e.max_runtime_s)}.</span>` : O}
        ${this.runDialogError ? T`<div class="error-text small">${this.runDialogError}</div>` : a ? T`<div class="error-text small">${a}</div>` : O}
        <div class="dialog-actions">
          <button type="button" @click=${() => this.closeRunDialog()}>Cancel</button>
          <button class="primary" type="submit" ?disabled=${this.runtimeAction !== null}>
            ${this.runtimeAction === `start_zone:${e.id}` ? "Starting…" : "Start run"}
          </button>
        </div>
      </form>
    </dialog>`;
	}
	renderTopbar() {
		return T`<header class="topbar">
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
		return T`
      ${this.error ? T`<div class="banner error">
            <div><strong>Error:</strong> ${this.error}</div>
            <button class="small" @click=${() => this.error = null}>Dismiss</button>
          </div>` : O}
      ${this.status ? T`<div class="banner ok">${this.status}</div>` : O}
      ${this.warnings.length > 0 ? T`<div class="banner warn">
            <strong>Advisories</strong>
            <ul>
              ${this.warnings.map((e) => T`<li>${e}</li>`)}
            </ul>
          </div>` : O}
    `;
	}
	renderRuntimeBanner() {
		let e = this.runtimeStatus?.active_runs ?? [];
		if (!this.runtimeError && e.length === 0) return O;
		let t = e.filter((e) => e.state === "running").length, n = e.filter((e) => e.state === "paused").length;
		return T`
      ${this.runtimeError ? T`<div class="banner error">
            <div><strong>Run error:</strong> ${this.runtimeError}</div>
            <button class="small" @click=${() => this.runtimeError = null}>Dismiss</button>
          </div>` : O}
      ${e.length === 0 ? O : T`<section class="card runtime-panel">
            <div class="runtime-head">
              <div>
                <h3>Active runs</h3>
                <span class="muted small">
                  Live status from Home Assistant.
                  ${this.dirty ? "Save changes before starting new runs." : ""}
                </span>
              </div>
              <div class="row wrap">
                ${t > 0 ? T`<button
                      class="small"
                      ?disabled=${this.runtimeAction !== null}
                      @click=${() => void this.controlRun("pause")}
                    >
                      ${this.runtimeAction === "pause:all" ? "Pausing…" : "Pause all"}
                    </button>` : O}
                ${n > 0 ? T`<button
                      class="small primary"
                      ?disabled=${this.runtimeAction !== null}
                      @click=${() => void this.controlRun("resume")}
                    >
                      ${this.runtimeAction === "resume:all" ? "Resuming…" : "Resume all"}
                    </button>` : O}
                <button
                  class="small danger"
                  ?disabled=${this.runtimeAction !== null}
                  @click=${() => void this.controlRun("cancel")}
                >
                  ${this.runtimeAction === "cancel:all" ? "Cancelling…" : "Cancel all"}
                </button>
              </div>
            </div>
            <div class="runtime-runs">${e.map((e) => this.renderActiveRun(e))}</div>
          </section>`}
    `;
	}
	renderActiveRun(e) {
		let t = e.kind === "sequence" ? e.sequence_name || e.sequence_id || "Sequence" : e.zone_name || e.zone_id || "Zone", n = e.state === "paused" ? "Valves closed while paused" : e.active_zone_names.length > 0 ? e.active_zone_names.join(", ") : "Preamble / waiting", r = Math.min(100, Math.max(0, e.progress_pct)), i = this.runtimeAction !== null, a = `pause:${e.run_id}`, o = `resume:${e.run_id}`, s = `cancel:${e.run_id}`;
		return T`<div class="runtime-run ${e.state}">
      <div class="runtime-run-top">
        <div class="runtime-run-title">
          <strong>${t}</strong>
          <span class="kind-badge" style="background:${e.kind === "sequence" ? "#1565c0" : "#2e7d32"}">
            ${e.kind === "sequence" ? "Sequence" : "Manual zone"}
          </span>
          <span class="chip ${e.state === "running" ? "ok" : "warn"}">
            ${e.state === "running" ? "Running" : "Paused"}
          </span>
        </div>
        <div class="row wrap">
          ${e.state === "running" ? T`<button class="small" ?disabled=${i} @click=${() => void this.controlRun("pause", e.run_id)}>
                ${this.runtimeAction === a ? "Pausing…" : "Pause"}
              </button>` : T`<button
                class="small primary"
                ?disabled=${i}
                @click=${() => void this.controlRun("resume", e.run_id)}
              >
                ${this.runtimeAction === o ? "Resuming…" : "Resume"}
              </button>`}
          <button class="small danger" ?disabled=${i} @click=${() => void this.controlRun("cancel", e.run_id)}>
            ${this.runtimeAction === s ? "Cancelling…" : "Cancel"}
          </button>
        </div>
      </div>
      <div class="progress"><div class="progress-fill ${e.state}" style="width:${r}%"></div></div>
      <div class="runtime-meta">
        <span>Elapsed ${I(e.elapsed_s)} / ${I(e.total_s)}</span>
        <span>Remaining ${I(e.remaining_s)}</span>
        <span>Zones: ${n}</span>
        ${e.flow_lpm === null ? O : T`<span>Design ${L(e.flow_lpm, 2)} L/min</span>`}
        ${e.measured_flow_lpm === null ? O : T`<span>Measured ${L(e.measured_flow_lpm, 2)} L/min</span>`}
        ${e.volume_l === null ? O : T`<span>Volume ${L(e.volume_l, 2)} L</span>`}
      </div>
      ${e.warnings.length > 0 ? T`<details class="runtime-warnings">
            <summary>${e.warnings.length} warning${e.warnings.length === 1 ? "" : "s"}</summary>
            <ul>
              ${e.warnings.map((e) => T`<li>${e}</li>`)}
            </ul>
          </details>` : O}
    </div>`;
	}
	renderActiveTab() {
		switch (this.tab) {
			case "zones": return this.renderZones();
			case "areas": return this.renderAreas();
			case "controllers": return this.renderControllers();
			case "sequences": return this.renderSequences();
			case "schedules": return this.renderSchedules();
			case "hydraulics": return this.renderHydraulics();
			case "weather": return this.renderWeather();
			case "preview": return this.renderPreview();
		}
	}
	renderZones() {
		let e = this.config;
		return T`
      <div class="section-head">
        <div>
          <h2>Zones</h2>
          <p class="muted">A zone is one physical valve entity and the emitters it supplies.</p>
        </div>
        <div class="row">
          ${this.renderActionButton("add", "Add zone", () => this.addZone(), { primary: !0 })}
          ${this.renderCollapseAllButton(this.zoneCollapseKeys(), "zones")}
        </div>
      </div>
      <div class="split">
        <div>
          ${e.zones.length === 0 ? T`<div class="card empty">No zones yet. Add your first valve zone to get started.</div>` : e.zones.map((e, t) => this.renderZone(e, t))}
        </div>
        <div class="card preview-card">
          <h3>Layout preview</h3>
          <p class="muted small">
            Areas and emitter positions while editing zones. Units are metres. Scroll to zoom, drag to pan.
          </p>
          ${this.renderLayoutPreview()}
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
		})), s = e.emitters ?? [], c = `zone:${e.id}`, l = ta(n, e, this.hass), u = { kind: "zones" }, d = e.allow_manual === !1 ? "Manual runs are disabled for this zone" : e.entity_id ? this.dirty ? "Save configuration changes first" : this.runtimeAction === null ? this.runtimeStatus?.active_runs.some((t) => t.kind === "zone" && t.zone_id === e.id) ? "This zone already has an active manual run" : null : "Another run action is in progress" : "Assign a valve entity first";
		return T`<details
      class="card collapsible reorderable ${this.reorderClasses(u, t)}"
      ?open=${!this.collapsed.has(c)}
      @toggle=${(e) => this.recordToggle(c, e)}
      @dragover=${(e) => this.handleReorderDragOver(e, u, t)}
      @drop=${(e) => this.handleReorderDrop(e, u, t)}
    >
      <summary class="card-head">
        ${$(T`<h3>${e.name || e.id}</h3>`, [T`<code class="id-chip">${e.id}</code>`], l, this.renderReorderHandle(u, t))}
        <div class="row">
          ${this.renderActionButton("play", "Run zone manually", () => this.openRunDialog(e), {
			primary: d === null,
			disabled: d !== null,
			tooltip: d ?? "Run zone manually"
		})}
          ${this.renderActionButton("delete", "Delete zone", () => this.removeZone(t), { danger: !0 })}
        </div>
      </summary>
      <div class="grid">
        ${Q("Name", J(e.name, (e) => this.setField([...r, "name"], e || void 0), { placeholder: "e.g. Back lawn" }))}
        ${Q("Valve entity", Y(this.hass, e.entity_id, (e) => this.setField([...r, "entity_id"], e ?? ""), { label: "Valve entity" }), "Entity that opens this valve (switch, valve, etc.).", { wide: !0 })}
        ${Q("Flow sensor entity", Y(this.hass, e.flow_entity_id, (e) => this.setField([...r, "flow_entity_id"], e), {
			label: "Flow sensor entity",
			domains: [
				"sensor",
				"input_number",
				"number"
			]
		}), "Optional measured-flow sensor. L/min, L/h and m³/h units are converted.", { wide: !0 })}
        ${Q("Controller", Z(e.controller_id, i, (e) => this.setField([...r, "controller_id"], e || void 0), { placeholder: "None (standalone)" }))}
        ${Q("Supply node", Z(e.supply_node, a, (e) => this.setField([...r, "supply_node"], e || void 0), { placeholder: "From controller or default root" }))}
        ${Q("Max runtime (min)", sc(e.max_runtime_s, (e) => this.setField([...r, "max_runtime_s"], e), { placeholder: "Unlimited" }), "Safety cap per activation. Blank means unlimited.")}
        <div class="field">
          <span class="label">Manual runs</span>
          ${cc(e.allow_manual !== !1, (e) => this.setField([...r, "allow_manual"], e), "Allow manual / ad-hoc runs")}
        </div>
      </div>

      <div class="subsection">
        <div class="sub-head">
          <h4>Emitters</h4>
          <div class="row">
            ${this.renderActionButton("paste", "Paste emitter", () => this.pasteEmitter(t))}
            ${this.renderActionButton("add", "Add emitter", () => this.addEmitter(t))}
            ${this.renderCollapseAllButton(this.emitterCollapseKeys(e), "emitters")}
          </div>
        </div>
        ${s.length === 0 ? T`<div class="grid">
              ${Q("Design flow (L/min)", X(e.flow_lpm, (e) => this.setField([...r, "flow_lpm"], e), { placeholder: "Optional" }), "Total zone flow, or add emitters below to derive it.")}
            </div>` : T`<div class="row wrap">
              <span class="muted small">Design flow from emitters:</span>
              <strong>${L(tr(e), 2)} L/min</strong>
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
		], s = `emitter:${a.id}:${n}`, c = di(i, e), l = (t, n) => {
			let r = [e.position?.[0] ?? 0, e.position?.[1] ?? 0];
			r[t] = n ?? 0, this.setField([...o, "position"], r);
		}, u = {
			kind: "emitters",
			zoneId: a.id
		};
		return T`<details
      class="subcard collapsible reorderable ${this.reorderClasses(u, n)}"
      ?open=${!this.collapsed.has(s)}
      @toggle=${(e) => this.recordToggle(s, e)}
      @dragover=${(e) => this.handleReorderDragOver(e, u, n)}
      @drop=${(e) => this.handleReorderDrop(e, u, n)}
    >
      <summary class="subcard-head">
        ${$(T`<strong>Emitter ${n + 1}</strong>`, [], T`${e.type === "rect" ? E`<svg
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
    </svg>` : e.type === "sector" ? (e.sweep_deg ?? 360) < 359.999 ? E`<svg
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
      </svg>` : E`<svg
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
    </svg>` : E`<svg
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
  </svg>`}<span>${c}</span>`, this.renderReorderHandle(u, n))}
        <div class="row">
          ${this.renderActionButton("copy", "Copy emitter", () => this.copyEmitter(t, n))}
          ${this.renderActionButton("cut", "Cut emitter", () => this.cutEmitter(t, n))}
          ${this.renderActionButton("delete", "Delete emitter", () => this.removeEmitter(t, n), { danger: !0 })}
        </div>
      </summary>
      <div class="grid">
        ${Q("Type", Z(e.type, [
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
				label: "Point dripper"
			}
		], (e) => this.setEmitterType(t, n, e)))}
        ${Q("Flow (L/min)", X(e.flow_lpm, (e) => this.setField([...o, "flow_lpm"], e ?? 0), { min: 0 }))}
        ${Q("Target area", Z(e.area_id, r, (e) => this.setField([...o, "area_id"], e || void 0), { placeholder: "Unassigned" }))}
        <div class="field-row">
          ${Q("Position X (m)", X(e.position?.[0], (e) => l(0, e)))}
          ${Q("Position Y (m)", X(e.position?.[1], (e) => l(1, e)))}
        </div>
        ${e.type === "sector" ? Q("Radius (m)", X(e.radius, (e) => this.setField([...o, "radius"], e ?? 1), { min: 0 })) : O}
        ${e.type === "sector" ? Q("Sweep (°)", X(e.sweep_deg ?? 360, (e) => this.setField([...o, "sweep_deg"], e ?? 360), {
			min: 0,
			max: 360
		})) : O}
        ${e.type === "sector" ? Q("Azimuth (°)", X(e.azimuth_deg ?? 0, (e) => this.setField([...o, "azimuth_deg"], e ?? 0)), "0 = north, increasing clockwise.") : O}
        ${e.type === "rect" ? Q("Width (m)", X(e.width, (e) => this.setField([...o, "width"], e ?? 1), { min: 0 })) : O}
        ${e.type === "rect" ? Q("Length (m)", X(e.length, (e) => this.setField([...o, "length"], e ?? 1), { min: 0 })) : O}
        ${e.type === "rect" ? Q("Rotation (°)", X(e.rotation_deg ?? 0, (e) => this.setField([...o, "rotation_deg"], e ?? 0))) : O}
      </div>
    </details>`;
	}
	renderAreas() {
		let e = this.config;
		return T`
      <div class="section-head">
        <div>
          <h2>Areas & layout</h2>
          <p class="muted">
            Define watered areas in metres and place emitters to preview coverage and precipitation rates.
          </p>
        </div>
        <div class="row">
          ${this.renderActionButton("add", "Add area", () => this.addArea(), { primary: !0 })}
          ${this.renderCollapseAllButton(this.areaCollapseKeys(), "areas")}
        </div>
      </div>
      <div class="split">
        <div>
          ${e.areas.length === 0 ? T`<div class="card empty">No areas yet. Areas are optional but unlock mm/h and ET calculations.</div>` : e.areas.map((e, t) => this.renderArea(e, t))}
        </div>
        <div class="card preview-card">
          <h3>Layout preview</h3>
          <p class="muted small">
            Read-only schematic of areas and emitters. Units are metres. Scroll to zoom, drag to pan.
          </p>
          ${this.renderLayoutPreview()}
        </div>
      </div>
    `;
	}
	renderArea(e, t) {
		let n = ["areas", t], r = e.shape, i = e.subareas ?? [], a = e.cutouts ?? [], o = `area:${e.id}`, s = i.length > 0 ? ` · ${i.length} subarea${i.length === 1 ? "" : "s"}` : "", c = a.length > 0 ? ` · ${a.length} cutout${a.length === 1 ? "" : "s"}` : "", l = `${ci(r)}${s}${c}`, u = { kind: "areas" };
		return T`<details
      class="card collapsible reorderable ${this.reorderClasses(u, t)}"
      ?open=${!this.collapsed.has(o)}
      @toggle=${(e) => this.recordToggle(o, e)}
      @dragover=${(e) => this.handleReorderDragOver(e, u, t)}
      @drop=${(e) => this.handleReorderDrop(e, u, t)}
    >
      <summary class="card-head">
        ${$(T`<h3>${e.name || e.id}</h3>`, [T`<code class="id-chip">${e.id}</code>`, T`<span class="chip">${L(function(e) {
			let t = (e.cutouts ?? []).reduce((e, t) => e + dn(t), 0);
			return Math.max(0, dn(e.shape) - t);
		}(e), 1)} m²</span>`], T`${li(r)}<span>${l}</span>`, this.renderReorderHandle(u, t))}
        ${this.renderActionButton("delete", "Delete area", () => this.removeArea(t), { danger: !0 })}
      </summary>
      <div class="area-fields">
        <div class="field-row">
          ${Q("Name", J(e.name, (e) => this.setField([...n, "name"], e || void 0), { placeholder: "e.g. Back lawn" }))}
          ${Q("Target (mm/day)", X(e.target_mm_per_day, (e) => this.setField([...n, "target_mm_per_day"], e), {
			min: 0,
			placeholder: "Optional"
		}), "Optional cap on the daily weather/ET water target (mm/day).")}
        </div>
        <div class="field-row">
          ${Q("Shape", Z(r.type, [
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
          ${Q("Colour", T`<div class="color-field">
              ${lc(oi(e, t), (e) => this.setField([...n, "color"], e))}
              ${e.color ? T`<button class="small" @click=${() => this.setField([...n, "color"], void 0)}>
                    Auto
                  </button>` : O}
            </div>`, "Used for the layout preview.")}
        </div>
        ${this.renderShapeParams(r, [...n, "shape"])}
      </div>
      <div class="subsection">
        <div class="sub-head">
          <h4>Subareas</h4>
          <div class="row">
            ${this.renderActionButton("paste", "Paste subarea", () => this.pasteSubarea(t))}
            ${this.renderActionButton("add", "Add subarea", () => this.addSubarea(t))}
            ${this.renderCollapseAllButton(this.subareaCollapseKeys(e), "subareas")}
          </div>
        </div>
        ${i.length === 0 ? T`<p class="muted small">
              Optional coloured parts of the area, drawn in order over the area fill.
            </p>` : i.map((e, n) => this.renderSubarea(t, n, e))}
      </div>
      <div class="subsection">
        <div class="sub-head">
          <h4>Cutouts</h4>
          <div class="row">
            ${this.renderActionButton("paste", "Paste cutout", () => this.pasteCutout(t))}
            ${this.renderActionButton("add", "Add cutout", () => this.addCutout(t))}
            ${this.renderCollapseAllButton(this.cutoutCollapseKeys(e), "cutouts")}
          </div>
        </div>
        ${a.length === 0 ? T`<p class="muted small">
              Optional exclusion subshapes subtracted from the area, such as paths, sheds or beds.
            </p>` : a.map((e, n) => this.renderCutout(t, n, e))}
      </div>
    </details>`;
	}
	renderSubarea(e, t, n) {
		let r = [
			"areas",
			e,
			"subareas",
			t
		], i = this.config?.areas[e]?.id ?? e, a = `subarea:${i}:${t}`, o = ci(n.shape), s = {
			kind: "subareas",
			areaId: String(i)
		};
		return T`<details
      class="subcard collapsible reorderable ${this.reorderClasses(s, t)}"
      ?open=${!this.collapsed.has(a)}
      @toggle=${(e) => this.recordToggle(a, e)}
      @dragover=${(e) => this.handleReorderDragOver(e, s, t)}
      @drop=${(e) => this.handleReorderDrop(e, s, t)}
    >
      <summary class="subcard-head">
        ${$(T`<strong>${n.name || `Subarea ${t + 1}`}</strong>`, [T`<span class="chip">Subarea ${t + 1}</span>`], T`${li(n.shape)}<span>${o}</span>`, this.renderReorderHandle(s, t))}
        <div class="row">
          ${this.renderActionButton("copy", "Copy subarea", () => this.copySubarea(e, t))}
          ${this.renderActionButton("cut", "Cut subarea", () => this.cutSubarea(e, t))}
          ${this.renderActionButton("delete", "Delete subarea", () => this.removeSubarea(e, t), { danger: !0 })}
        </div>
      </summary>
      <div class="area-fields">
        <div class="field-row">
          ${Q("Name", J(n.name ?? void 0, (e) => this.setField([...r, "name"], e || void 0), { placeholder: "e.g. Left plant bed" }))}
          ${Q("Colour", T`<div class="color-field">
              ${lc(si(n, e, t), (e) => this.setField([...r, "color"], e))}
              ${n.color ? T`<button class="small" @click=${() => this.setField([...r, "color"], void 0)}>
                    Auto
                  </button>` : O}
            </div>`, "Drawn over the area in definition order.")}
        </div>
        <div class="field-row single">
          ${Q("Shape", Z(n.shape.type, [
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
		], (n) => this.setSubareaShapeType(e, t, n)))}
        </div>
        ${this.renderShapeParams(n.shape, [...r, "shape"])}
      </div>
    </details>`;
	}
	renderCutout(e, t, n) {
		let r = [
			"areas",
			e,
			"cutouts",
			t
		], i = this.config?.areas[e]?.id ?? e, a = `cutout:${i}:${t}`, o = ci(n), s = {
			kind: "cutouts",
			areaId: String(i)
		};
		return T`<details
      class="subcard collapsible reorderable ${this.reorderClasses(s, t)}"
      ?open=${!this.collapsed.has(a)}
      @toggle=${(e) => this.recordToggle(a, e)}
      @dragover=${(e) => this.handleReorderDragOver(e, s, t)}
      @drop=${(e) => this.handleReorderDrop(e, s, t)}
    >
      <summary class="subcard-head">
        ${$(T`<strong>Cutout ${t + 1}</strong>`, [], T`${li(n)}<span>${o}</span>`, this.renderReorderHandle(s, t))}
        <div class="row">
          ${this.renderActionButton("copy", "Copy cutout", () => this.copyCutout(e, t))}
          ${this.renderActionButton("cut", "Cut cutout", () => this.cutCutout(e, t))}
          ${this.renderActionButton("delete", "Delete cutout", () => this.removeCutout(e, t), { danger: !0 })}
        </div>
      </summary>
      <div class="area-fields">
        <div class="field-row single">
          ${Q("Shape", Z(n.type, [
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
		return e.type === "rect" ? T`
        <div class="field-row">
          ${Q("X (m)", X(e.x, (e) => n("x", e ?? 0)))}
          ${Q("Y (m)", X(e.y, (e) => n("y", e ?? 0)))}
        </div>
        <div class="field-row">
          ${Q("Width (m)", X(e.width, (e) => n("width", e ?? 1), { min: 0 }))}
          ${Q("Height (m)", X(e.height, (e) => n("height", e ?? 1), { min: 0 }))}
        </div>
        <div class="field-row">
          ${Q("Rotation (°)", X(e.rotation_deg ?? 0, (e) => n("rotation_deg", e ?? 0), {
			min: -360,
			max: 720
		}), "Rotates around the rectangle centre, clockwise.")}
        </div>
      ` : e.type === "circle" ? T`
        <div class="field-row">
          ${Q("X (m)", X(e.x, (e) => n("x", e ?? 0)))}
          ${Q("Y (m)", X(e.y, (e) => n("y", e ?? 0)))}
        </div>
        <div class="field-row">
          ${Q("Radius (m)", X(e.radius, (e) => n("radius", e ?? 1), { min: 0 }))}
          ${Q("Sweep (°)", X(e.sweep_deg ?? 360, (e) => n("sweep_deg", e ?? 360), {
			min: 0,
			max: 360
		}))}
        </div>
        <div class="field-row">
          ${Q("Azimuth (°)", X(e.azimuth_deg ?? 0, (e) => n("azimuth_deg", e ?? 0), {
			min: -360,
			max: 720
		}), "0° = north, increasing clockwise.")}
        </div>
      ` : T`<label class="field">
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
	currentLayoutTab() {
		return this.tab === "zones" ? "zones" : "areas";
	}
	layoutView(e) {
		let t = this.layoutViews[e];
		if (t) return t;
		let n = {
			zoom: 1,
			panX: 0,
			panY: 0
		};
		return this.layoutViews[e] = n, n;
	}
	layoutPaddedBounds(e) {
		let t = this.layoutBounds(e), n = Math.max(t.maxX - t.minX, 1), r = Math.max(t.maxY - t.minY, 1);
		return function(e, t) {
			return {
				minX: e.minX - t,
				minY: e.minY - t,
				maxX: e.maxX + t,
				maxY: e.maxY + t
			};
		}(t, Math.max(n, r) * .02 + .05);
	}
	renderLayoutPreview() {
		let e = this.currentLayoutTab(), t = this.layoutView(e), n = t.zoom > 1.000001, r = !n && Math.abs(t.panX) < 1e-6 && Math.abs(t.panY) < 1e-6, i = this.layoutPanDrag?.tab === e;
		return T`<div
      class="svg-wrap layout-wrap ${n ? "zoomed" : ""} ${i ? "panning" : ""}"
    >
      ${this.renderLayoutSvg()}
      <div class="layout-toolbar" role="group" aria-label="Layout preview controls">
        <button
          class="small icon-button"
          title="Zoom out"
          aria-label="Zoom out"
          ?disabled=${t.zoom <= 1.000001}
          @click=${() => this.zoomLayout(1 / dr)}
        >
          ${ui("zoom-out")}
        </button>
        <span class="layout-zoom-label" aria-live="polite">${Math.round(t.zoom * 100)}%</span>
        <button
          class="small icon-button"
          title="Zoom in"
          aria-label="Zoom in"
          ?disabled=${t.zoom >= 15.999999}
          @click=${() => this.zoomLayout(dr)}
        >
          ${ui("zoom-in")}
        </button>
        <button
          class="small icon-button"
          title="Reset layout view"
          aria-label="Reset layout view"
          ?disabled=${r}
          @click=${() => this.resetLayoutView()}
        >
          ${ui("reset")}
        </button>
      </div>
    </div>`;
	}
	zoomLayout(e) {
		let t = this.layoutView(this.currentLayoutTab()), n = Math.max(lr, Math.min(ur, t.zoom * e));
		Math.abs(n - t.zoom) < 1e-6 || (t.zoom = n, n <= 1.000001 && (t.panX = 0, t.panY = 0), this.requestUpdate());
	}
	resetLayoutView() {
		let e = this.currentLayoutTab();
		this.layoutViews[e] = {
			zoom: 1,
			panX: 0,
			panY: 0
		}, this.layoutPanDrag = null, this.requestUpdate();
	}
	handleLayoutWheel(e) {
		if (!this.config || e.deltaY === 0) return;
		let t = this.currentLayoutTab(), n = this.layoutView(t), r = this.layoutPaddedBounds(this.config), i = e.currentTarget.getBoundingClientRect();
		if (i.width <= 0 || i.height <= 0) return;
		let a = r.maxX - r.minX, o = r.maxY - r.minY, s = a / n.zoom, c = o / n.zoom, l = Math.min(i.width / s, i.height / c);
		if (!Number.isFinite(l) || l <= 0) return;
		e.preventDefault();
		let u = (i.width - s * l) / 2, d = (i.height - c * l) / 2, f = (r.minX + r.maxX) / 2, p = (r.minY + r.maxY) / 2, m = f + n.panX, h = p + n.panY, g = m - s / 2 + (e.clientX - i.left - u) / l, ee = h - c / 2 + (e.clientY - i.top - d) / l, _ = Math.exp(-e.deltaY * .0015), v = Math.max(lr, Math.min(ur, n.zoom * _));
		if (Math.abs(v - n.zoom) < 1e-6) return;
		let y = v / n.zoom;
		n.zoom = v, n.panX = g - (g - m) / y - f, n.panY = ee - (ee - h) / y - p, v <= 1.000001 && (n.panX = 0, n.panY = 0), this.requestUpdate();
	}
	startLayoutPan(e) {
		if (e.button !== 0 || !e.isPrimary || !this.config) return;
		let t = this.currentLayoutTab();
		this.layoutView(t).zoom <= 1.000001 || (e.preventDefault(), e.currentTarget.setPointerCapture?.(e.pointerId), this.layoutPanDrag = {
			tab: t,
			pointerId: e.pointerId,
			lastClientX: e.clientX,
			lastClientY: e.clientY
		}, this.requestUpdate());
	}
	moveLayoutPan(e) {
		let t = this.layoutPanDrag;
		if (!t || t.pointerId !== e.pointerId || t.tab !== this.currentLayoutTab() || !this.config) return;
		e.preventDefault();
		let n = e.currentTarget.getBoundingClientRect(), r = this.layoutPaddedBounds(this.config), i = this.layoutView(t.tab), a = r.maxX - r.minX, o = r.maxY - r.minY, s = a / i.zoom, c = o / i.zoom, l = Math.min(n.width / s, n.height / c);
		!Number.isFinite(l) || l <= 0 || (i.panX -= (e.clientX - t.lastClientX) / l, i.panY -= (e.clientY - t.lastClientY) / l, t.lastClientX = e.clientX, t.lastClientY = e.clientY, this.requestUpdate());
	}
	endLayoutPan(e) {
		let t = this.layoutPanDrag;
		if (!t || t.pointerId !== e.pointerId) return;
		let n = e.currentTarget;
		n.hasPointerCapture?.(e.pointerId) && n.releasePointerCapture(e.pointerId), this.layoutPanDrag = null, this.requestUpdate();
	}
	layoutBounds(e) {
		let t = null;
		for (let n of e.areas) {
			t = or(t, ar(n.shape));
			for (let e of n.subareas ?? []) t = or(t, ar(e.shape));
		}
		for (let n of e.zones) for (let e of n.emitters ?? []) {
			if (!e.position) continue;
			let [n, r] = e.position, i = .5;
			e.type === "sector" ? i = e.radius ?? 1 : e.type === "rect" && (i = Math.max((e.width ?? 1) / 2, (e.length ?? 1) / 2)), t = or(t, {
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
		let e = this.config, t = this.layoutBounds(e), n = Math.max(t.maxX - t.minX, 1), r = Math.max(t.maxY - t.minY, 1), i = this.layoutPaddedBounds(e), a = i.maxX - i.minX, o = i.maxY - i.minY, s = this.layoutView(this.currentLayoutTab()), c = a / s.zoom, l = o / s.zoom, u = (i.minX + i.maxX) / 2 + s.panX, d = (i.minY + i.maxY) / 2 + s.panY, f = `${u - c / 2} ${d - l / 2} ${c} ${l}`, p = Math.max(n, r) * .018, m = new Map(e.areas.map((e, t) => [e.id, oi(e, t)]));
		return T`<svg
      viewBox=${f}
      preserveAspectRatio="xMidYMid meet"
      class="layout-svg"
      @pointerdown=${(e) => this.startLayoutPan(e)}
      @pointermove=${(e) => this.moveLayoutPan(e)}
      @pointerup=${(e) => this.endLayoutPan(e)}
      @pointercancel=${(e) => this.endLayoutPan(e)}
      @lostpointercapture=${(e) => this.endLayoutPan(e)}
      @wheel=${(e) => this.handleLayoutWheel(e)}
      @dblclick=${() => this.resetLayoutView()}
    >
      <defs>
        <pattern id="grid" width="1" height="1" patternUnits="userSpaceOnUse">
          <path d="M 1 0 L 0 0 0 1" fill="none" stroke="#9e9e9e" stroke-width="0.02" opacity="0.35" />
        </pattern>
        ${e.areas.map((e, t) => {
			let n = e.cutouts ?? [];
			return n.length === 0 ? O : E`<mask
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
      ${e.areas.map((e, t) => this.renderAreaSvg(e, m.get(e.id) ?? R[0], t))}
      ${e.zones.map((e) => (e.emitters ?? []).map((t) => this.renderEmitterSvg(t, e.name || e.id, p)))}
    </svg>`;
	}
	renderShapeSvg(e, t, n) {
		let r = n === void 0 ? O : E`<title>${n}</title>`;
		if (e.type === "rect") {
			let n = e.rotation_deg ?? 0, i = n ? `rotate(${n} ${e.x + e.width / 2} ${e.y + e.height / 2})` : O;
			return E`<rect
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
			return n >= 359.999 ? E`<circle cx=${e.x} cy=${e.y} r=${e.radius} style=${t}>
          ${r}
        </circle>` : E`<path
        d=${sr(e.x, e.y, e.radius, n, e.azimuth_deg ?? 0)}
        style=${t}
      >
        ${r}
      </path>`;
		}
		return E`<polygon points=${e.points.map(([e, t]) => `${e},${t}`).join(" ")} style=${t}>
      ${r}
    </polygon>`;
	}
	renderAreaSvg(e, t, n) {
		let r = e.name || e.id, i = e.subareas ?? [], a = e.cutouts ?? [], o = `fill:${t};fill-opacity:0.22;stroke:${t};stroke-width:0.05;vector-effect:non-scaling-stroke`, s = `fill:none;stroke:${t};stroke-width:1.2;stroke-dasharray:4 3;vector-effect:non-scaling-stroke`, c = E`${this.renderShapeSvg(e.shape, o, r)}${i.map((e, t) => {
			let i = si(e, n, t), a = `${r} · ${e.name || `Subarea ${t + 1}`}`;
			return this.renderShapeSvg(e.shape, `fill:${i};fill-opacity:0.65;stroke:${i};stroke-width:0.05;vector-effect:non-scaling-stroke`, a);
		})}`;
		return E`<g>
      ${a.length > 0 ? E`<g mask="url(#${`area-cutout-mask-${n}`})">${c}</g>` : c}
      ${a.map((e, t) => this.renderShapeSvg(e, s, `${r} · cutout ${t + 1}`))}
    </g>`;
	}
	renderEmitterSvg(e, t, n) {
		if (!e.position) return O;
		let [r, i] = e.position, a = `${t} · ${e.type} · ${L(e.flow_lpm, 2)} L/min`, o = "fill:#1565c0;fill-opacity:0.28;stroke:#0d47a1;stroke-width:0.035;vector-effect:non-scaling-stroke";
		if (e.type === "drip") return E`<g>
        <circle
          cx=${r}
          cy=${i}
          r=${n}
          fill="#1565c0"
          fill-opacity="0.25"
          stroke="#0d47a1"
          stroke-width="0.05"
          vector-effect="non-scaling-stroke"
        />
        <circle cx=${r} cy=${i} r=${n * .45} fill="#0d47a1" />
        <title>
          ${a} @ (${L(r, 2)}, ${L(i, 2)})
        </title>
      </g>`;
		if (e.type === "sector") return E`<path
        d=${sr(r, i, e.radius ?? 1, e.sweep_deg ?? 360, e.azimuth_deg ?? 0)}
        style=${o}
      >
        <title>${a}</title>
      </path>`;
		let s = e.width ?? 1, c = e.length ?? 1;
		return E`<rect
      x=${r - s / 2}
      y=${i - c / 2}
      width=${s}
      height=${c}
      transform="rotate(${e.rotation_deg ?? 0} ${r} ${i})"
      style=${o}
    >
      <title>${a}</title>
    </rect>`;
	}
	renderControllers() {
		let e = this.config;
		return T`
      <div class="section-head">
        <div>
          <h2>Controllers</h2>
          <p class="muted">
            Optional hardware groups: master valve, concurrency limits and valve switching delays.
          </p>
        </div>
        <div class="row">
          ${this.renderActionButton("add", "Add controller", () => this.createController(), { primary: !0 })}
          ${this.renderCollapseAllButton(this.controllerCollapseKeys(), "controllers")}
        </div>
      </div>
      ${e.controllers.length === 0 ? T`<div class="card empty">Zones can run without a controller. Add one to model shared hardware limits.</div>` : e.controllers.map((e, t) => this.renderController(e, t))}
    `;
	}
	renderController(e, t) {
		let n = this.config, r = ["controllers", t], i = n.hydraulics.nodes.map((e) => ({
			value: e.id,
			label: `${e.name || e.id} (${e.kind})`
		})), a = `controller:${e.id}`, o = function(e, t, n) {
			let r = [];
			if (t.master_valve && r.push(`Master ${ea(n, t.master_valve)}`), t.max_parallel_zones !== void 0 && r.push(`Max ${t.max_parallel_zones} parallel`), t.supply_node) {
				let n = e.hydraulics.nodes.find((e) => e.id === t.supply_node);
				r.push(`Supply ${n?.name || t.supply_node}`);
			}
			return r.length > 0 ? r.join(" · ") : "No limits configured";
		}(n, e, this.hass);
		return T`<details
      class="card collapsible"
      ?open=${!this.collapsed.has(a)}
      @toggle=${(e) => this.recordToggle(a, e)}
    >
      <summary class="card-head">
        ${$(T`<h3>${e.name || e.id}</h3>`, [T`<code class="id-chip">${e.id}</code>`], o)}
        ${this.renderActionButton("delete", "Delete controller", () => this.deleteController(t), { danger: !0 })}
      </summary>
      <div class="grid">
        ${Q("Name", J(e.name, (e) => this.setField([...r, "name"], e || void 0), { placeholder: "e.g. Back garden manifold" }))}
        ${Q("Master valve / pump entity", Y(this.hass, e.master_valve, (e) => this.setField([...r, "master_valve"], e), { label: "Master valve or pump entity" }), "Optional shared valve or pump switch opened before zones.", { wide: !0 })}
        ${Q("Supply node", Z(e.supply_node, i, (e) => this.setField([...r, "supply_node"], e || void 0), { placeholder: "Default hydraulic root" }))}
        ${Q("Max parallel zones", X(e.max_parallel_zones, (e) => this.setField([...r, "max_parallel_zones"], e), {
			min: 1,
			step: 1,
			placeholder: "Unlimited"
		}))}
        ${Q("Preamble (s)", X(e.preamble_s, (e) => this.setField([...r, "preamble_s"], e ?? 0), { min: 0 }), "Delay between opening the master valve and the first zone.")}
        ${Q("Postamble (s)", X(e.postamble_s, (e) => this.setField([...r, "postamble_s"], e ?? 0), { min: 0 }), "Delay before closing the master valve after the last zone.")}
        ${Q("Inter-zone delay (s)", X(e.inter_zone_delay_s, (e) => this.setField([...r, "inter_zone_delay_s"], e ?? 0), { min: 0 }))}
      </div>
    </details>`;
	}
	renderSequences() {
		let e = this.config;
		return T`
      <div class="section-head">
        <div>
          <h2>Sequences</h2>
          <p class="muted">
            Reusable run trees. Serial groups run one step after another; parallel groups start together.
          </p>
        </div>
        <div class="row">
          ${this.renderActionButton("paste", "Paste sequence", () => void this.pasteSequence(), { disabled: e.zones.length === 0 })}
          ${this.renderActionButton("add", "Add sequence", () => this.addSequence(), {
			primary: !0,
			disabled: e.zones.length === 0
		})}
          ${this.renderCollapseAllButton(this.sequenceCollapseKeys(), "sequences")}
        </div>
      </div>
      ${e.zones.length === 0 ? T`<div class="card empty">Add at least one zone before creating sequences.</div>` : e.sequences.length === 0 ? T`<div class="card empty">No sequences yet. Create one to schedule or preview a run.</div>` : e.sequences.map((e, t) => this.renderSequence(e, t))}
    `;
	}
	renderSequence(e, t) {
		let n = er(e.root), r = `sequence:${e.id}`, i = function(e) {
			let t = [], n = (e) => {
				e.kind === "zone" ? t.push(e.zone_id) : e.steps.forEach(n);
			};
			return n(e.root), `${e.root.kind === "zone" ? "Single zone" : e.root.kind === "serial" ? "Serial" : "Parallel"} · ${t.length} zone step${t.length === 1 ? "" : "s"}`;
		}(e), a = this.runtimeStatus?.sequences[e.id]?.state ?? "idle";
		return T`<details
      class="card collapsible"
      ?open=${!this.collapsed.has(r)}
      @toggle=${(e) => this.recordToggle(r, e)}
    >
      <summary class="card-head">
        ${$(T`<h3>${e.name || e.id}</h3>`, [
			T`<code class="id-chip">${e.id}</code>`,
			T`<span class="chip">Total ${I(n)}</span>`,
			...a === "idle" ? [] : [T`<span class="chip ${a === "running" ? "ok" : "warn"}">
                    ${a === "running" ? "Running" : "Paused"}
                  </span>`]
		], i)}
        <div class="row">
          ${this.renderActionButton("copy", "Copy sequence", () => this.copySequence(t))}
          ${this.renderActionButton("cut", "Cut sequence", () => this.cutSequence(t))}
          <button
            class="small ${a === "idle" ? "primary" : ""}"
            ?disabled=${this.dirty || this.runtimeAction !== null || a !== "idle"}
            title=${this.dirty ? "Save configuration changes first" : "Start this sequence"}
            @click=${(t) => {
			t.preventDefault(), t.stopPropagation(), this.startSequenceRun(e.id);
		}}
          >
            ${this.runtimeAction === `start_sequence:${e.id}` ? "Starting…" : a === "running" ? "Running" : a === "paused" ? "Paused" : "Start"}
          </button>
          <button
            class="small"
            @click=${(e) => {
			e.preventDefault(), e.stopPropagation(), this.previewSequence(t);
		}}
          >
            Preview
          </button>
          ${this.renderActionButton("delete", "Delete sequence", () => this.removeSequence(t), { danger: !0 })}
        </div>
      </summary>
      <div class="grid">
        ${Q("Name", J(e.name, (e) => this.setField([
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
		let a = this.config, o = P(t, n);
		if (!o) return T`<div class="step-leaf muted">Missing step</div>`;
		if (!rc(o)) {
			let s = a.zones.map((e) => ({
				value: e.id,
				label: `${e.name || e.id} (${e.id})`
			})), c = [
				"sequences",
				e,
				...n
			];
			return T`<div
        class="step-leaf ${this.stepDragClasses(t.id, n)}"
        @dragover=${(e) => this.handleLeafDragOver(e, t.id, n)}
        @drop=${(e) => this.handleLeafDrop(e, t.id, n)}
      >
        ${r ? O : this.renderStepDragHandle(t.id, n)}
        <span class="step-badge">Valve</span>
        <div class="step-leaf-main">
          ${Z(o.zone_id, s, (e) => this.setField([...c, "zone_id"], e))}
          <label class="inline-field">
            <span>Duration (min)</span>
            ${sc(o.duration_s, (e) => this.setField([...c, "duration_s"], e ?? 0), { min: 0 })}
          </label>
        </div>
        ${i ? this.renderActionButton("delete", "Delete step", () => this.removeStep(e, n), { danger: !0 }) : O}
      </div>`;
		}
		let s = [
			"sequences",
			e,
			...n
		], c = `step:${t.id}:${n.join(".")}`, l = this.collapsed.has(c), u = this.stepDragClasses(t.id, n);
		return T`<div
      class="step-group ${o.kind} ${u}"
      @dragover=${(e) => this.handleGroupDragOver(e, t.id, n)}
      @drop=${(e) => this.handleGroupDrop(e, t.id, n)}
    >
      ${r ? O : T`<div class="step-group-gutter">
            ${this.renderStepDragHandle(t.id, n)}
          </div>`}
      <div class="step-group-body">
        <div
          class="step-group-head"
          @click=${(e) => {
			e.target?.closest("button") || this.toggleSectionCollapsed(c);
		}}
        >
          ${this.renderSectionCollapseButton(c, `${o.kind} group`)}
          <button
            class="step-badge step-kind-toggle ${o.kind}"
            title=${o.kind === "serial" ? "Serial — runs one after another. Click to switch to parallel." : "Parallel — runs at the same time. Click to switch to serial."}
            aria-label=${o.kind === "serial" ? "Group type serial. Switch to parallel." : "Group type parallel. Switch to serial."}
            @click=${(e) => {
			e.preventDefault(), e.stopPropagation(), this.setField([...s, "kind"], o.kind === "serial" ? "parallel" : "serial");
		}}
          >
            <span>${o.kind === "serial" ? "Serial" : "Parallel"}</span>
            ${function(e) {
			return E`<svg width="19" height="12" viewBox="0 0 19 12" aria-hidden="true">
    <rect x="0.5" y="0.5" width="18" height="11" rx="5.5" fill="currentColor" fill-opacity="0.16" />
    <circle cx=${e === "parallel" ? 13.5 : 5.5} cy="6" r="3.5" fill="currentColor" />
  </svg>`;
		}(o.kind)}
          </button>
          <span class="chip">${I(er(o))}</span>
          <div class="spacer"></div>
          ${i ? this.renderActionButton("delete", "Delete group", () => this.removeStep(e, n), { danger: !0 }) : O}
        </div>
        ${l ? O : T`<div class="step-list">
                ${o.steps.map((r, i) => this.renderStep(e, t, [
			...n,
			"steps",
			i
		], !1, o.steps.length > 1))}
              </div>
              <div class="row">
                ${this.renderTextActionButton("+ zone", "Add zone step", () => this.addStep(e, n, "zone"), { disabled: a.zones.length === 0 })}
                ${this.renderTextActionButton("+ group", "Add nested group", () => this.addStep(e, n, "group"), { disabled: a.zones.length === 0 })}
              </div>`}
      </div>
    </div>`;
	}
	renderSchedules() {
		let e = this.config;
		return T`
      <div class="section-head">
        <div>
          <h2>Schedules</h2>
          <p class="muted">
            Trigger a sequence by time or sun event, with month/weekday filters and a runtime policy.
          </p>
        </div>
        <div class="row">
          ${this.renderActionButton("paste", "Paste schedule", () => void this.pasteSchedule(), { disabled: e.sequences.length === 0 })}
          ${this.renderActionButton("add", "Add schedule", () => this.addSchedule(), {
			primary: !0,
			disabled: e.sequences.length === 0
		})}
          ${this.renderCollapseAllButton(this.scheduleCollapseKeys(), "schedules")}
        </div>
      </div>
      ${e.sequences.length === 0 ? T`<div class="card empty">Create a sequence before adding schedules.</div>` : e.schedules.length === 0 ? T`<div class="card empty">No schedules yet.</div>` : e.schedules.map((e, t) => this.renderSchedule(e, t))}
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
			}, r = [n.type === "time" ? n.time : `${n.event === "sunrise" ? "Sunrise" : "Sunset"}${n.offset_s ? ` ${n.offset_s > 0 ? "+" : ""}${L(n.offset_s, 0)}s` : ""}`, e.sequences.find((e) => e.id === t.sequence_id)?.name || t.sequence_id];
			t.anchor === "finish" && r.push("finish anchor");
			let i = t.runtime ?? { type: "fixed" };
			return i.type === "scale" ? r.push(`×${L(i.factor ?? 1, 2)}`) : i.type === "duration" ? r.push(I(i.duration_s)) : i.type === "et" && r.push("ET runtime"), r.join(" · ");
		}(n, e), l = this.runtimeStatus?.schedules?.[e.id], u = l?.next_run ? na(l.next_run) : "", d = { kind: "schedules" };
		return T`<details
      class="card collapsible reorderable ${this.reorderClasses(d, t)}"
      ?open=${!this.collapsed.has(s)}
      @toggle=${(e) => this.recordToggle(s, e)}
      @dragover=${(e) => this.handleReorderDragOver(e, d, t)}
      @drop=${(e) => this.handleReorderDrop(e, d, t)}
    >
      <summary class="card-head">
        ${$(T`<h3>${e.name || e.id}</h3>`, [
			T`<code class="id-chip">${e.id}</code>`,
			T`<span class="chip ${e.enabled === !1 ? "warn" : "ok"}">
              ${e.enabled === !1 ? "Disabled" : "Enabled"}
            </span>`,
			...l?.state === "running" || l?.state === "paused" ? [T`<span class="chip ${l.state === "running" ? "ok" : "warn"}">
                    ${l.state === "running" ? "Running" : "Paused"}
                  </span>`] : u ? [T`<span class="chip" title="Next scheduled run: ${u}">
                      Next ${u}
                    </span>`] : [],
			...l?.last_result === "failed" ? [T`<span
                    class="chip warn"
                    title=${l.last_error ?? "Last trigger failed"}
                  >
                    Last run failed
                  </span>`] : []
		], c, this.renderReorderHandle(d, t))}
        <div class="row">
          ${this.renderActionButton("copy", "Copy schedule", () => this.copySchedule(t))}
          ${this.renderActionButton("cut", "Cut schedule", () => this.cutSchedule(t))}
          <button
            class="small"
            ?disabled=${!n.sequences.some((t) => t.id === e.sequence_id)}
            @click=${(e) => {
			e.preventDefault(), e.stopPropagation(), this.previewSchedule(t);
		}}
          >
            Preview
          </button>
          ${this.renderActionButton("delete", "Delete schedule", () => this.removeSchedule(t), { danger: !0 })}
        </div>
      </summary>

      <div class="grid">
        ${Q("Name", J(e.name, (e) => this.setField([...r, "name"], e || void 0), { placeholder: "e.g. Summer mornings" }))}
        ${Q("Sequence", Z(e.sequence_id, o, (e) => this.setField([...r, "sequence_id"], e)))}
        <div class="field">
          <span class="label">State</span>
          ${cc(e.enabled !== !1, (e) => this.setField([...r, "enabled"], e), "Enabled")}
        </div>
        <div class="field">
          <span class="label">Anchor</span>
          ${Z(e.anchor ?? "start", [{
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
          ${Q("Trigger type", Z(i.type, [{
			value: "time",
			label: "Clock time"
		}, {
			value: "sun",
			label: "Sun event"
		}], (e) => this.setScheduleWhenType(t, e)))}
          ${i.type === "time" ? Q("Time (local)", function(e, t) {
			return T`<input
    type="time"
    .value=${e ?? "06:00"}
    @change=${(e) => t(e.target.value || "06:00")}
  />`;
		}(i.time, (e) => this.setField([...r, "when"], {
			type: "time",
			time: e
		}))) : T`
                ${Q("Sun event", Z(i.event, [{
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
                ${Q("Offset (s)", X(i.offset_s ?? 0, (e) => this.setField([...r, "when"], {
			type: "sun",
			event: i.event,
			offset_s: e ?? 0
		})), "Negative = before the sun event.")}
              `}
        </div>

        <div class="grid">
          <div class="field">
            <span class="label">Months ${e.months == null ? "(all year)" : ""}</span>
            <div class="check-grid">
              ${ni.map((n, r) => {
			let i = r + 1;
			return T`<label class="check compact">
                  <input
                    type="checkbox"
                    .checked=${e.months == null || e.months.includes(i)}
                    @change=${() => this.toggleScheduleValue(t, "months", i, ii)}
                  />
                  <span>${n}</span>
                </label>`;
		})}
            </div>
          </div>
          <div class="field">
            <span class="label">Weekdays ${e.weekdays == null ? "(every day)" : ""}</span>
            <div class="check-grid">
              ${ri.map((n, r) => T`<label class="check compact">
                  <input
                    type="checkbox"
                    .checked=${e.weekdays == null || e.weekdays.includes(r)}
                    @change=${() => this.toggleScheduleValue(t, "weekdays", r, ai)}
                  />
                  <span>${n}</span>
                </label>`)}
            </div>
          </div>
        </div>
      </div>

      ${l ? T`<div class="subsection">
            <h4>Live status</h4>
            <div class="row wrap">
              <span class="muted small">State:</span>
              <strong>${l.state}</strong>
              ${u ? T`<span class="muted small">Next run:</span>
                    <strong>${u}</strong>` : O}
              ${l.last_triggered_at ? T`<span class="muted small">Last trigger:</span>
                    <span>${na(l.last_triggered_at)}</span>` : O}
              ${l.last_run_status ? T`<span class="muted small">Last run:</span>
                    <span>${l.last_run_status}</span>` : O}
            </div>
            ${l.last_error ? T`<div class="error-text small">${l.last_error}</div>` : O}
            ${l.next_error ? T`<div class="error-text small">${l.next_error}</div>` : O}
          </div>` : O}

      <div class="subsection">
        <h4>Runtime policy</h4>
        <div class="grid">
          ${Q("Policy", Z(a.type, [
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
			},
			{
				value: "et",
				label: "Weather / ET calculated durations"
			}
		], (e) => this.setScheduleRuntimeType(t, e)))}
          ${a.type === "scale" ? Q("Factor", X(a.factor ?? 1, (e) => this.setField([...r, "runtime"], {
			type: "scale",
			factor: e ?? 1
		}), { min: .001 })) : O}
          ${a.type === "duration" ? Q("Total duration (min)", sc(a.duration_s, (e) => this.setField([...r, "runtime"], {
			type: "duration",
			duration_s: e ?? 0
		}), { placeholder: "e.g. 20" })) : O}
        </div>
      </div>
    </details>`;
	}
	renderHydraulics() {
		let e = this.config, { nodes: t, edges: n } = e.hydraulics, r = function(e, t) {
			let n = [], r = [];
			for (let t of e.hydraulics.nodes) {
				let e = ao(t);
				n.push({
					id: t.id,
					kind: t.kind,
					...e,
					color: V[t.kind],
					summary: ra(t)
				});
			}
			for (let t of e.hydraulics.edges) n.some((e) => e.id === t.from) && n.some((e) => e.id === t.to) && r.push({
				from: t.from,
				to: t.to,
				label: B(t.max_flow_lpm) ? `${L(t.max_flow_lpm, 1)} L/min` : void 0,
				summary: ia(t)
			});
			let i = new Set(r.map((e) => e.to)), a = e.hydraulics.nodes.filter((e) => !i.has(e.id)).map((e) => e.id);
			for (let i of e.zones) {
				let o = `zone:${i.id}`, s = i.name || i.id, c = i.emitters ?? [], l = c.length > 0 ? tr(i) : i.flow_lpm ?? null, u = [c.length > 0 ? `${c.length} emitter${c.length === 1 ? "" : "s"}` : "Zone valve"];
				u.push(l === null ? "Flow unknown" : `${L(l, 2)} L/min`);
				let d = u.join(" · ");
				n.push({
					id: o,
					kind: "zone",
					title: s,
					subtitle: d,
					width: io(s, d),
					color: V.zone,
					summary: ta(e, i, t)
				});
				let f = oo(e, i, a);
				f && r.push({
					from: f,
					to: o,
					summary: l === null ? "Supply link" : `Supplies ${L(l, 2)} L/min`,
					derived: !0
				}), c.forEach((t, a) => {
					let s = `emitter:${i.id}:${a}`, c = `Emitter ${a + 1}`, l = [t.type === "sector" ? "Sector" : t.type === "rect" ? "Rect throw" : "Dripper", `${L(t.flow_lpm, 2)} L/min`];
					if (t.area_id) {
						let n = e.areas.find((e) => e.id === t.area_id);
						l.push(n?.name || t.area_id);
					}
					let u = l.join(" · ");
					n.push({
						id: s,
						kind: "emitter",
						title: c,
						subtitle: u,
						width: io(c, u),
						color: V.emitter,
						summary: di(e, t)
					}), r.push({
						from: o,
						to: s,
						summary: `${L(t.flow_lpm, 2)} L/min`,
						derived: !0
					});
				});
			}
			return {
				nodes: n,
				edges: r
			};
		}(e, this.hass), i = sa.filter((e) => r.nodes.some((t) => t.kind === e)), a = {
			nodes: r.nodes.filter((e) => !this.hiddenSchematicKinds.has(e.kind)),
			edges: []
		}, o = new Set(a.nodes.map((e) => e.id));
		a.edges = r.edges.filter((e) => o.has(e.from) && o.has(e.to));
		let s = this.collapsed.has(no), c = r.nodes.length === 0;
		return T`
      <div class="section-head">
        <div>
          <h2>Hydraulics</h2>
          <p class="muted">
            Optional flow network: water source → pump → pipes/manifolds → zones. Flow budgets are checked
            against sequences in the timeline preview.
          </p>
        </div>
      </div>

      <div class="section-head">
        <div>
          <h2>Schematic</h2>
          <p class="muted small">
            Flow runs left to right. Solid links are configured connections and labels show their max flow;
            dashed links connect zones and emitters from their supply settings.
          </p>
        </div>
        <div class="row">
          ${this.renderSectionCollapseButton(no, "schematic", c)}
        </div>
      </div>
      ${c ? T`<div class="card empty">
            No hydraulic nodes yet. Add a water source (mains supply, rainwater harvesting or reservoir), and
            optionally a pump or manifold, to model supply limits.
          </div>` : s ? O : T`<div class="card">
              <div class="hydraulic-legend" role="group" aria-label="Show or hide schematic node types">
                ${i.map((e) => {
			let t = !this.hiddenSchematicKinds.has(e);
			return T`<button
                    class="hydraulic-legend-item ${t ? "" : "off"}"
                    aria-pressed=${t}
                    title="${t ? "Hide" : "Show"} ${H[e]} in schematic"
                    @click=${() => this.toggleSchematicKind(e)}
                  >
                    <span
                      class="hydraulic-legend-icon"
                      style="background:${V[e]}"
                    >
                      <svg
                        class="hydraulic-icon"
                        viewBox="0 0 16 16"
                        width="13"
                        height="13"
                        aria-hidden="true"
                      >
                        ${ro(e)}
                      </svg>
                    </span>
                    ${H[e]}
                  </button>`;
		})}
              </div>
              ${a.nodes.length === 0 ? T`<p class="muted small">
                    All node types are hidden. Use the legend to show them again.
                  </p>` : T`<div class="svg-wrap">${this.renderHydraulicSvg(a)}</div>`}
            </div>`}

      <div class="section-head compact">
        <div>
          <h2>Nodes</h2>
          <p class="muted">
            Water sources, storage, pumps and junction points in the flow network.
          </p>
        </div>
        <div class="row">
          ${this.renderActionButton("add", "Add node", () => this.addNode(), { primary: !0 })}
          ${this.renderCollapseAllButton(this.nodeCollapseKeys(), "nodes")}
        </div>
      </div>
      ${t.length === 0 ? T`<div class="card empty">No hydraulic nodes yet. Add a water source to start modelling supply limits.</div>` : t.map((e, t) => this.renderNode(e, t))}

      <div class="section-head compact">
        <div>
          <h2>Connections</h2>
          <p class="muted">
            Edges carry water from one node to another. Multiple incoming edges can merge feeds, but the
            network must stay acyclic. Zone and emitter links in the schematic are derived from zone supply
            settings.
          </p>
        </div>
        <div class="row">
          ${this.renderActionButton("add", "Add connection", () => this.addEdge(), { disabled: t.length < 2 })}
          ${this.renderCollapseAllButton(this.edgeCollapseKeys(), "connections")}
        </div>
      </div>
      ${n.length === 0 ? T`<div class="card empty">No connections yet. Add nodes and connect them to form a tree.</div>` : n.map((e, t) => this.renderEdge(e, t))}
    `;
	}
	renderNode(e, t) {
		let n = [
			"hydraulics",
			"nodes",
			t
		], r = `node:${e.id}`, i = ra(e);
		return T`<details
      class="card collapsible"
      ?open=${!this.collapsed.has(r)}
      @toggle=${(e) => this.recordToggle(r, e)}
    >
      <summary class="card-head">
        ${$(T`<h3>${e.name || e.id}</h3>`, [T`<code class="id-chip">${e.id}</code>`, T`<span class="kind-badge" style="background:${V[e.kind] ?? "#607d8b"}">
              <svg
                class="hydraulic-icon"
                viewBox="0 0 16 16"
                width="13"
                height="13"
                aria-hidden="true"
              >
                ${ro(e.kind)}
              </svg>
              ${H[e.kind] ?? e.kind}
            </span>`], i)}
        ${this.renderActionButton("delete", "Delete node", () => this.removeNode(t), { danger: !0 })}
      </summary>
      <div class="grid">
        ${Q("Name", J(e.name, (e) => this.setField([...n, "name"], e || void 0), { placeholder: "e.g. Main intake" }))}
        ${Q("Kind", Z(e.kind, oa.map((e) => ({
			value: e,
			label: H[e]
		})), (e) => this.setField([...n, "kind"], e)))}
        ${Q(e.kind === "pump" ? "Pump switch entity" : "Entity", Y(this.hass, e.entity_id, (e) => this.setField([...n, "entity_id"], e), {
			label: e.kind === "pump" ? "Pump switch entity" : "Entity",
			domains: e.kind === "pump" ? [
				"switch",
				"valve",
				"input_boolean",
				"light",
				"fan"
			] : [
				"sensor",
				"input_number",
				"number"
			]
		}), e.kind === "pump" ? "Entity that turns on this pump. Pumps open before and close after the valves." : "Optional entity for future monitoring; not actuated by runs.", { wide: !0 })}
        ${Q("Max flow (L/min)", X(e.max_flow_lpm, (e) => this.setField([...n, "max_flow_lpm"], e), {
			min: 0,
			placeholder: "Unknown"
		}))}
        ${Q("Supply pressure (bar)", X(e.pressure_bar, (e) => this.setField([...n, "pressure_bar"], e), {
			min: 0,
			placeholder: "Optional"
		}))}
        ${e.kind === "pump" ? Q("Max pressure (bar)", X(e.max_pressure_bar, (e) => this.setField([...n, "max_pressure_bar"], e), {
			min: 0,
			placeholder: "Optional"
		})) : O}
        ${aa.has(e.kind) ? Q("Volume (L)", X(e.volume_l, (e) => this.setField([...n, "volume_l"], e), {
			min: 0,
			placeholder: "Optional"
		})) : O}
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
			label: `${e.name || e.id} (${H[e.kind] ?? e.kind})`
		})), a = (e) => n.hydraulics.nodes.find((t) => t.id === e)?.name || e, o = `edge:${e.from}:${e.to}:${t}`, s = ia(e);
		return T`<details
      class="card collapsible"
      ?open=${!this.collapsed.has(o)}
      @toggle=${(e) => this.recordToggle(o, e)}
    >
      <summary class="card-head">
        ${$(T`<h3>${a(e.from)} → ${a(e.to)}</h3>`, [], s)}
        ${this.renderActionButton("delete", "Delete connection", () => this.removeEdge(t), { danger: !0 })}
      </summary>
      <div class="grid">
        ${Q("From", Z(e.from, i, (e) => this.setField([...r, "from"], e)))}
        ${Q("To", Z(e.to, i, (e) => this.setField([...r, "to"], e)))}
        ${Q("Max flow (L/min)", X(e.max_flow_lpm, (e) => this.setField([...r, "max_flow_lpm"], e), {
			min: 0,
			placeholder: "Unknown"
		}))}
        ${Q("Length (m)", X(e.length_m, (e) => this.setField([...r, "length_m"], e), {
			min: 0,
			placeholder: "Optional"
		}))}
        ${Q("Diameter (mm)", X(e.diameter_mm, (e) => this.setField([...r, "diameter_mm"], e), {
			min: 0,
			placeholder: "Optional"
		}))}
      </div>
    </details>`;
	}
	renderHydraulicSvg(e) {
		if (e.nodes.length === 0) return T``;
		let { width: t, height: n, boxes: r } = function(e, t) {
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
			let u = Math.max(0, ...s.values()), d = Array.from({ length: u + 1 }, () => []);
			for (let t of e) d[s.get(t.id) ?? 0].push(t.id);
			let f = d.map((e) => Math.max(0, ...e.map((e) => n.get(e).width))), p = [], m = da;
			for (let e = 0; e <= u; e += 1) p.push(m), m += f[e] + ua;
			let h = m - ua + da, g = e.filter((e) => (r.get(e.id) ?? []).length === 0).map((e) => e.id), ee = new Map(g.map((e, t) => [e, t])), _ = /* @__PURE__ */ new Map();
			for (let e = u; e >= 0; --e) {
				let t = d[e].map((e, t) => {
					let n = r.get(e) ?? [], i;
					if (n.length === 0) i = (ee.get(e) ?? 0) * 76;
					else {
						let e = n.map((e) => _.get(e) ?? 0);
						i = (Math.min(...e) + Math.max(...e)) / 2;
					}
					return {
						id: e,
						order: t,
						desired: i
					};
				});
				t.sort((e, t) => e.desired - t.desired || e.order - t.order);
				let n = [];
				t.forEach((e, t) => {
					for (n.push({
						start: t,
						end: t,
						value: e.desired - t * 76
					}); n.length >= 2;) {
						let e = n[n.length - 1], t = n[n.length - 2];
						if (t.value <= e.value) break;
						let r = t.end - t.start + 1, i = e.end - e.start + 1, a = r + i, o = (t.value * r + e.value * i) / a;
						n.splice(n.length - 2, 2, {
							start: t.start,
							end: e.end,
							value: o
						});
					}
				});
				for (let e of n) for (let n = e.start; n <= e.end; n += 1) _.set(t[n].id, e.value + n * 76);
			}
			let v = Math.min(0, ..._.values());
			if (v < 0) for (let [e, t] of _) _.set(e, t - v);
			let y = Math.max(0, ..._.values()) + U + 52, te = /* @__PURE__ */ new Map();
			for (let t of e) {
				let e = s.get(t.id) ?? 0;
				te.set(t.id, {
					node: t,
					x: p[e] + (f[e] - t.width) / 2,
					y: (_.get(t.id) ?? 0) + da,
					width: t.width,
					title: t.title,
					subtitle: t.subtitle
				});
			}
			return {
				width: h,
				height: y,
				boxes: te
			};
		}(e.nodes, e.edges);
		return T`<svg viewBox="0 0 ${t} ${n}" class="hydraulic-svg">
      ${e.edges.map((e) => {
			let t = r.get(e.from), n = r.get(e.to);
			if (!t || !n) return O;
			let i = t.x + t.width, a = t.y + U / 2, o = n.x, s = n.y + U / 2, c = Math.max(22, (o - i) * .55), l = (i + o - 2) / 2, u = (a + s) / 2, d = e.derived ? "#8a9aa3" : "#78909c", f = t.title, p = n.title;
			return E`<g class="hydraulic-edge">
          <path
            d="M ${i} ${a} C ${i + c} ${a} ${o - c} ${s} ${o - 2} ${s}"
            fill="none"
            stroke=${d}
            stroke-width="2"
            stroke-dasharray=${e.derived ? "6 5" : "none"}
          />
          <polygon
            points="${o - 10},${s - 5} ${o - 2},${s} ${o - 10},${s + 5}"
            fill=${d}
          />
          ${e.label ? E`<text x=${l} y=${u - 7} text-anchor="middle" class="svg-edge-label">
                ${e.label}
              </text>` : O}
          <title>${f} → ${p} · ${e.summary}</title>
        </g>`;
		})}
      ${e.nodes.map((e) => {
			let t = r.get(e.id);
			if (!t) return O;
			let n = t.y + U / 2, i = t.width - eo - to, a = so(t.title, i, 6.9), o = so(t.subtitle, i, 5.7);
			return E`<g class="hydraulic-node">
          <g transform="translate(${t.x} ${t.y})">
            ${function(e, t, n, r) {
				return e === "rainwater" ? E`<rect width=${t} height=${n} rx=${n / 2} fill=${r} />` : e === "reservoir" ? E`<path d="M 12 0 H ${t - 12} C ${t - 2} 0 ${t} ${n * .28} ${t} ${n / 2} C ${t} ${n * .72} ${t - 2} ${n} ${t - 12} ${n} H 12 C 2 ${n} 0 ${n * .72} 0 ${n / 2} C 0 ${n * .28} 2 0 12 0 Z" fill=${r} />` : e === "pump" ? E`<path d="M ${13} 0 H ${t - 13} L ${t} ${13} V ${n - 13} L ${t - 13} ${n} H ${13} L 0 ${n - 13} V ${13} Z" fill=${r} />` : e === "manifold" ? E`<path d="M ${15} 0 H ${t - 15} L ${t} ${n / 2} L ${t - 15} ${n} H ${15} L 0 ${n / 2} Z" fill=${r} />` : e === "zone" ? E`<path d="M 14 0 H ${t - 14} L ${t} 14 V ${n} L 14 ${n} L 0 ${n - 14} V 0 Z" fill=${r} />` : e === "emitter" ? E`<rect width=${t} height=${n} rx="10" fill=${r} />` : E`<path d="M 12 0 H ${t - 14} L ${t} ${n / 2} L ${t - 14} ${n} H 12 Q 0 ${n} 0 ${n - 12} V 12 Q 0 0 12 0 Z" fill=${r} />`;
			}(e.kind, t.width, U, e.color)}
          </g>
          <circle cx=${t.x + 24} cy=${n} r="12" fill="rgba(255, 255, 255, 0.18)" />
          <g
            class="hydraulic-icon hydraulic-node-icon"
            transform="translate(${t.x + 16} ${t.y + 19})"
          >
            ${ro(e.kind)}
          </g>
          <text x=${t.x + eo} y=${n - 2} class="svg-node-title">
            ${a}
          </text>
          <text x=${t.x + eo} y=${n + 12} class="svg-node-sub">
            ${o}
          </text>
          <title>${e.title} · ${H[e.kind]} · ${e.summary}</title>
        </g>`;
		})}
    </svg>`;
	}
	renderWeather() {
		let e = this.config.weather ?? nr(), t = ["weather"], n = this.runtimeStatus?.weather, r = Object.values(n?.zones ?? {}), i = n?.rainfall_source === "sensor" ? "rain sensor" : n?.rainfall_source === "forecast" ? "weather forecast" : "none configured";
		return T`
      <div class="section-head">
        <div>
          <h2>Weather / ET</h2>
          <p class="muted">
            Derive per-zone runtimes from reference evapotranspiration, effective rainfall, mapped area
            geometry, flow rate and precipitation rate.
          </p>
        </div>
      </div>
      <div class="card">
        <div class="grid">
          <div class="field">
            <span class="label">Weather calculations</span>
            ${cc(e.enabled !== !1, (e) => this.setField([...t, "enabled"], e), "Enable weather and ET calculations")}
          </div>
          ${Q("Rainfall effectiveness", X(e.rainfall_effectiveness ?? .8, (e) => this.setField([...t, "rainfall_effectiveness"], e ?? .8), {
			min: 0,
			max: 1,
			step: .05
		}), "Fraction of rainfall that offsets ET (0–1).")}
          ${Q("Weather entity", Y(this.hass, e.weather_entity ?? void 0, (e) => this.setField([...t, "weather_entity"], e), {
			label: "Weather entity",
			domains: ["weather"]
		}), "Optional daily forecast for temperatures and rainfall.", { wide: !0 })}
          ${Q("Reference ET sensor", Y(this.hass, e.reference_et_entity ?? void 0, (e) => this.setField([...t, "reference_et_entity"], e), {
			label: "Reference ET sensor",
			domains: [
				"sensor",
				"input_number",
				"number"
			]
		}), "Optional ET₀ depth sensor (mm/day or in/day). Overrides Hargreaves when available.", { wide: !0 })}
          ${Q("Min temperature sensor", Y(this.hass, e.min_temperature_entity ?? void 0, (e) => this.setField([...t, "min_temperature_entity"], e), {
			label: "Min temperature sensor",
			domains: [
				"sensor",
				"input_number",
				"number"
			]
		}), "Optional daily minimum used by Hargreaves; overrides the forecast minimum.")}
          ${Q("Max temperature sensor", Y(this.hass, e.max_temperature_entity ?? void 0, (e) => this.setField([...t, "max_temperature_entity"], e), {
			label: "Max temperature sensor",
			domains: [
				"sensor",
				"input_number",
				"number"
			]
		}), "Optional daily maximum used by Hargreaves; overrides the forecast maximum.")}
          ${Q("Rainfall sensor", Y(this.hass, e.rainfall_entity ?? void 0, (e) => this.setField([...t, "rainfall_entity"], e), {
			label: "Rainfall sensor",
			domains: [
				"sensor",
				"input_number",
				"number"
			]
		}), "Optional daily rainfall total (mm or in). Falls back to forecast precipitation.", { wide: !0 })}
        </div>
        <p class="hint">
          Reference ET uses the ET sensor first, otherwise Hargreaves from daily minimum/maximum
          temperatures and Home Assistant latitude. Save changes before relying on live values.
        </p>
      </div>

      <div class="card">
        <div class="card-head">
          <div>
            <h3>Live calculation</h3>
            <p class="muted small">
              Uses the saved configuration and current sensor or forecast values.
            </p>
          </div>
          <button class="small" @click=${() => void this.refreshRuntime()}>Refresh</button>
        </div>
        ${n ? T`
              <div class="row wrap">
                <span class="chip ${n.available ? "ok" : "warn"}">
                  ${n.available ? "Available" : "Unavailable"}
                </span>
                ${n.method ? T`<span class="muted small">Method</span>
                      <strong>${n.method}</strong>` : O}
                ${n.available ? T`<span class="muted small">ET₀</span>
                      <strong>${L(n.et0_mm, 2)} mm/day</strong>
                      <span class="muted small">Rain</span>
                      <strong>${L(n.rainfall_mm, 2)} mm</strong>
                      <span class="muted small">(${i})</span>
                      <span class="muted small">Effective</span>
                      <strong>${L(n.effective_rain_mm, 2)} mm</strong>` : O}
                <span class="muted small">Computed</span>
                <span>${na(n.computed_at)}</span>
              </div>
              ${n.error ? T`<div class="error-text small">${n.error}</div>` : O}
              ${n.warnings.length > 0 ? T`<details class="runtime-warnings">
                    <summary>
                      ${n.warnings.length} warning${n.warnings.length === 1 ? "" : "s"}
                    </summary>
                    <ul>
                      ${n.warnings.map((e) => T`<li>${e}</li>`)}
                    </ul>
                  </details>` : O}
              ${r.length > 0 ? T`<div class="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Zone</th>
                          <th>Flow (L/min)</th>
                          <th>Area (m²)</th>
                          <th>Precip. (mm/h)</th>
                          <th>Required (mm)</th>
                          <th>Calculated runtime</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${r.map((e) => T`<tr>
                            <td>${e.zone_name}</td>
                            <td>${L(e.flow_lpm, 2)}</td>
                            <td>${L(e.area_m2, 1)}</td>
                            <td>${L(e.precip_mm_h, 2)}</td>
                            <td>${L(e.required_mm, 2)}</td>
                            <td>${I(e.duration_s)}</td>
                            <td>
                              ${e.error ? T`<span class="error-text small">${e.error}</span>` : e.warning ? T`<span class="warn-text small">${e.warning}</span>` : T`<span class="muted small">Ready</span>`}
                            </td>
                          </tr>`)}
                      </tbody>
                    </table>
                  </div>` : T`<div class="muted small">No zones configured for weather calculations.</div>`}
            ` : T`<div class="muted small">Waiting for weather status…</div>`}
      </div>
    `;
	}
	renderPreview() {
		let e = this.config;
		if (e.sequences.length === 0) return T`<div class="card empty">
        Create at least one sequence first, then preview its timeline and diagnostics here.
      </div>`;
		let t = e.sequences.some((e) => e.id === this.previewSeq) ? this.previewSeq : e.sequences[0].id;
		return T`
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
          ${Q("Sequence", Z(t, e.sequences.map((e) => ({
			value: e.id,
			label: `${e.name || e.id} (${e.id})`
		})), (e) => {
			this.previewSeq = e, this.plan = null, this.previewError = null;
		}))}
          ${Q("Runtime mode", Z(this.previewMode, [{
			value: "scale",
			label: "Scale durations by factor"
		}, {
			value: "duration",
			label: "Fit into total duration"
		}], (e) => {
			this.previewMode = e === "duration" ? "duration" : "scale", this.plan = null, this.previewError = null;
		}))}
          ${this.previewMode === "scale" ? Q("Scale factor", X(this.previewScale, (e) => {
			this.previewScale = e ?? 1, this.plan = null, this.previewError = null;
		}, { min: .001 })) : Q("Total duration (min)", X(this.previewDurationMin, (e) => {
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
      ${this.previewError ? T`<div class="banner error"><strong>Preview failed:</strong> ${this.previewError}</div>` : O}
      ${this.plan ? this.renderPlan(this.plan) : T`<div class="card empty">Choose a sequence and runtime mode, then compute the timeline.</div>`}
      ${this.renderRunHistory(t)}
    `;
	}
	renderRunHistory(e) {
		let t = this.runtimeHistory.filter((t) => t.sequence_id === e), n = t.map((e) => `history:${e.run_id}`), r = (this.runtimeStatus?.active_runs ?? []).filter((t) => t.sequence_id === e);
		return T`<div class="card">
      <div class="card-head">
        <div>
          <h3>Run history</h3>
          <p class="muted small">
            Actual wall-clock valve intervals and pauses recorded by Home Assistant. Newest first.
          </p>
        </div>
        <div class="row">
          ${this.renderCollapseAllButton(n, "run history")}
          <button class="small" @click=${() => void this.refreshHistory()}>Refresh</button>
        </div>
      </div>
      ${r.map((e) => this.renderActiveRun(e))}
      ${t.length === 0 ? T`<div class="muted small">No completed or interrupted runs recorded for this sequence yet.</div>` : t.map((e) => this.renderHistoryRun(e))}
    </div>`;
	}
	renderHistoryRun(e) {
		let t = `history:${e.run_id}`, n = new Date(e.started_at), r = Number.isNaN(n.getTime()) ? e.started_at : n.toLocaleString();
		return T`<details
      class="history-run"
      ?open=${!this.collapsed.has(t)}
      @toggle=${(e) => this.recordToggle(t, e)}
    >
      <summary>
        <span class="collapse-caret">${uc()}</span>
        <span class="history-summary-main">
          <strong>${r}</strong>
          <span class="chip ${e.status === "completed" ? "ok" : "warn"}">${e.status}</span>
          <span class="muted small">
            ${I(e.active_duration_s)} active
            ${e.wall_duration_s > e.active_duration_s + .5 ? ` · ${I(e.wall_duration_s)} wall` : ""}
            ${e.volume_l === null ? "" : ` · ${L(e.volume_l, 2)} L`}
            ${e.flow_lpm === null ? "" : ` · ${L(e.flow_lpm, 2)} L/min`}
          </span>
        </span>
      </summary>
      <div class="history-body">
        ${e.error ? T`<div class="error-text small">${e.error}</div>` : O}
        ${this.renderRunTimeline(e)}
        <div class="runtime-meta">
          <span>Planned ${I(e.planned_duration_s)}</span>
          <span>Active ${I(e.active_duration_s)}</span>
          <span>Wall ${I(e.wall_duration_s)}</span>
          ${e.scale === null ? O : T`<span>Scale ×${L(e.scale, 3)}</span>`}
          ${e.mode ? T`<span>Mode ${e.mode}</span>` : O}
          ${e.pauses.length > 0 ? T`<span>${e.pauses.length} pause${e.pauses.length === 1 ? "" : "s"}</span>` : O}
        </div>
        ${e.warnings.length > 0 ? T`<details class="runtime-warnings">
              <summary>${e.warnings.length} warning${e.warnings.length === 1 ? "" : "s"}</summary>
              <ul>
                ${e.warnings.map((e) => T`<li>${e}</li>`)}
              </ul>
            </details>` : O}
      </div>
    </details>`;
	}
	renderRunTimeline(e) {
		let t = Math.max(e.wall_duration_s, 1), n = /* @__PURE__ */ new Map();
		for (let t of e.leaves) n.has(t.zone_id) || n.set(t.zone_id, {
			name: t.zone_name || t.zone_id,
			intervals: []
		});
		for (let t of e.zone_intervals) n.has(t.zone_id) || n.set(t.zone_id, {
			name: t.zone_name || t.zone_id,
			intervals: []
		}), n.get(t.zone_id).intervals.push(t);
		let r = e.pauses.map((t) => ({
			start_s: t.start_s,
			end_s: t.end_s ?? e.wall_duration_s
		}));
		return T`<div class="gantt run-gantt">
      <div class="gantt-row gantt-axis-row">
        <div class="gantt-label muted small">Zone</div>
        <div class="gantt-track axis">
          ${[
			0,
			.25,
			.5,
			.75,
			1
		].map((e) => T`<span class="tick" style="left:${e * 100}%">
                ${I(t * e)}
              </span>`)}
        </div>
      </div>
      ${Array.from(n.entries()).map(([e, n]) => T`<div class="gantt-row">
          <div class="gantt-label">${n.name}</div>
          <div class="gantt-track">
            ${r.map((e) => T`<div
                class="gantt-pause"
                style="left:${Math.max(0, e.start_s) / t * 100}%;width:${Math.max((Math.min(t, e.end_s ?? t) - Math.max(0, e.start_s)) / t * 100, 0)}%"
                title="Paused ${I(e.start_s)} → ${I(e.end_s ?? t)}"
              ></div>`)}
            ${n.intervals.map((n) => {
			let r = n.start_s / t * 100, i = Math.max((n.end_s - n.start_s) / t * 100, .8), a = n.end_s - n.start_s >= t * .12 ? I(n.end_s - n.start_s) : "";
			return T`<div
                class="gantt-bar history"
                style="left:${r}%;width:${i}%"
                title="${e}: ${I(n.start_s)} → ${I(n.end_s)}"
              >
                ${a}
              </div>`;
		})}
          </div>
        </div>`)}
    </div>`;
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
		return T`
      <div class="stat-grid">
        <div class="stat">
          <span class="muted small">Total duration</span>
          <strong>${I(e.total_duration_s)}</strong>
        </div>
        <div class="stat">
          <span class="muted small">Scale factor</span>
          <strong>×${L(e.scale, 3)}</strong>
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

      ${e.analysis.errors.length > 0 ? T`<div class="banner error">
            <strong>Errors — this sequence cannot run as planned</strong>
            <ul>
              ${e.analysis.errors.map((e) => T`<li>${e}</li>`)}
            </ul>
          </div>` : O}
      ${e.analysis.warnings.length + e.config_warnings.length > 0 ? T`<div class="banner warn">
            <strong>Warnings</strong>
            <ul>
              ${e.analysis.warnings.map((e) => T`<li>${e}</li>`)}
              ${e.config_warnings.map((e) => T`<li>${e}</li>`)}
            </ul>
          </div>` : T`<div class="banner ok">No errors or warnings for this plan.</div>`}

      <div class="card">
        <h3>Timeline</h3>
        <div class="gantt">
          <div class="gantt-row gantt-axis-row">
            <div class="gantt-label muted small">Zone</div>
            <div class="gantt-track axis">
              ${i.map((t) => T`<span class="tick" style="left:${t * 100}%">
                    ${I(e.total_duration_s * t)}
                  </span>`)}
            </div>
          </div>
          ${r.map(([n, r]) => T`<div class="gantt-row">
              <div class="gantt-label">${r.name}</div>
              <div class="gantt-track">
                ${r.leaves.map((n) => {
			let i = n.start_s / t * 100, a = Math.max(n.duration_s / t * 100, .8), o = n.duration_s >= e.total_duration_s * .12 ? I(n.duration_s) : "";
			return T`<div
                    class="gantt-bar"
                    style="left:${i}%;width:${a}%"
                    title="${r.name}: ${I(n.start_s)} → ${I(n.end_s)} (${I(n.duration_s)})"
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
              ${Object.entries(e.zone_metrics).map(([t, n]) => T`<tr>
                <td>${((e) => a.zones.find((t) => t.id === e)?.name || e)(t)}</td>
                <td>${I(e.zone_totals[t] ?? 0)}</td>
                <td>${L(n.flow_lpm, 2)}</td>
                <td>${L(n.area_m2, 1)}</td>
                <td>${L(n.precip_mm_h, 2)}</td>
              </tr>`)}
            </tbody>
          </table>
        </div>
      </div>
    `;
	}
};
cr = el, cr.properties = {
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
	previewError: { state: !0 },
	runtimeStatus: { state: !0 },
	runtimeHistory: { state: !0 },
	runtimeError: { state: !0 },
	runtimeAction: { state: !0 },
	runDialogZoneId: { state: !0 },
	runDialogMode: { state: !0 },
	runDialogError: { state: !0 }
}, cr.styles = e`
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

    .warn-text {
      color: var(--warning-color, #ef6c00);
    }

    button {
      font: inherit;
      font-weight: 500;
      white-space: nowrap;
      border-radius: 6px;
      border: 1px solid var(--divider-color, #e0e0e0);
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #212121);
      padding: 7px 13px;
      cursor: pointer;
      transition: background 120ms ease, border-color 120ms ease, filter 120ms ease, opacity 120ms ease;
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
      background: var(--error-color, #c62828);
      color: var(--text-primary-color, #fff);
      border-color: transparent;
    }

    button.danger:hover:not(:disabled) {
      border-color: transparent;
      filter: brightness(0.9);
    }

    button.small {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 28px;
      padding: 4px 9px;
      font-size: 12px;
    }

    button.icon-button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      padding: 0;
      font-size: 16px;
      line-height: 1;
    }

    button.icon-button svg {
      display: block;
    }

    button.disclosure-toggle {
      border-color: transparent;
      background: transparent;
      color: var(--secondary-text-color, #727272);
    }

    button.disclosure-toggle:hover:not(:disabled) {
      border-color: transparent;
      color: var(--primary-text-color, #212121);
    }

    button.disclosure-toggle svg {
      transition: transform 120ms ease;
    }

    button.disclosure-toggle[aria-expanded="true"] svg {
      transform: rotate(90deg);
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
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: 0 0 auto;
      width: 14px;
      height: 18px;
      color: var(--secondary-text-color, #727272);
      transition: transform 120ms ease;
    }

    .collapse-caret svg {
      display: block;
    }

    details.collapsible[open] > summary .collapse-caret {
      transform: rotate(90deg);
    }

    .collapsed-summary {
      display: none;
      align-items: flex-start;
      gap: 4px;
      min-width: 0;
      font-size: 12px;
      font-weight: 400;
      line-height: 1.4;
      color: var(--secondary-text-color, #727272);
      overflow-wrap: anywhere;
    }

    .collapsed-summary > span {
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .collapsed-summary svg {
      flex-shrink: 0;
      margin-top: 2px;
    }

    details.collapsible:not([open]) > summary .collapsed-summary {
      display: flex;
    }

    .section-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: nowrap;
      margin: 4px 0 16px;
    }

    .section-head > div:first-child {
      flex: 1 1 auto;
      min-width: 0;
    }

    .section-head > .row {
      flex: 0 0 auto;
      flex-wrap: nowrap;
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
      flex-wrap: nowrap;
    }

    .card-head,
    .subcard-head {
      align-items: flex-start;
    }

    .card-head {
      margin-bottom: 12px;
    }

    .card-head > .row,
    .sub-head > .row,
    .subcard-head > .row {
      flex: 0 0 auto;
      flex-wrap: nowrap;
    }

    .card-head > button,
    .sub-head > button,
    .subcard-head > button {
      flex: none;
    }

    .sub-head > h4 {
      flex: 1 1 auto;
      min-width: 0;
    }

    .card-title {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      flex: 1 1 auto;
      min-width: 0;
    }

    .card-title > .collapse-caret {
      margin-top: 0;
    }

    .card-title-body {
      display: flex;
      flex-direction: column;
      gap: 3px;
      flex: 1 1 auto;
      min-width: 0;
    }

    .card-title-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      min-width: 0;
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

    .grid > .field-row {
      grid-column: 1 / -1;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }

    .field.wide {
      grid-column: span 2;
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

    .runtime-panel {
      border-color: rgba(3, 169, 244, 0.35);
    }

    .runtime-head,
    .runtime-run-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }

    .runtime-head {
      margin-bottom: 12px;
    }

    .runtime-runs {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .runtime-run {
      border: 1px solid var(--divider-color, #e0e0e0);
      border-left: 3px solid var(--primary-color, #03a9f4);
      border-radius: 8px;
      padding: 10px 12px;
      background: var(--secondary-background-color, rgba(0, 0, 0, 0.02));
      margin-bottom: 10px;
    }

    .runtime-run.paused {
      border-left-color: var(--warning-color, #ef6c00);
    }

    .runtime-run-title {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .progress {
      height: 10px;
      border-radius: 999px;
      background: var(--divider-color, #e0e0e0);
      overflow: hidden;
      margin: 10px 0;
    }

    .progress-fill {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, var(--primary-color, #03a9f4), #0277bd);
      transition: width 250ms linear;
    }

    .progress-fill.paused {
      background: var(--warning-color, #ef6c00);
    }

    .runtime-meta {
      display: flex;
      gap: 6px 14px;
      flex-wrap: wrap;
      font-size: 12px;
      color: var(--secondary-text-color, #616161);
    }

    .runtime-warnings {
      margin-top: 8px;
      font-size: 12px;
    }

    .runtime-warnings summary {
      cursor: pointer;
      color: #a34c00;
    }

    .runtime-warnings ul {
      margin: 4px 0 0;
      padding-left: 18px;
    }

    dialog.run-dialog {
      border: none;
      border-radius: 12px;
      padding: 0;
      width: min(420px, calc(100vw - 32px));
      max-width: none;
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #212121);
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.35);
    }

    dialog.run-dialog::backdrop {
      background: rgba(0, 0, 0, 0.45);
    }

    .dialog-body {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 18px 20px;
    }

    .dialog-body h3 {
      margin: 0 0 4px;
      font-size: 18px;
    }

    .dialog-body p {
      margin: 0;
    }

    .dialog-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 4px;
    }

    .history-run {
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      padding: 8px 12px;
      margin-top: 10px;
      background: var(--secondary-background-color, rgba(0, 0, 0, 0.02));
    }

    .history-run > summary {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      list-style: none;
      user-select: none;
    }

    .history-run > summary::-webkit-details-marker {
      display: none;
    }

    .history-run[open] > summary .collapse-caret {
      transform: rotate(90deg);
    }

    .history-summary-main {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      min-width: 0;
    }

    .history-body {
      margin-top: 10px;
    }

    .gantt-pause {
      position: absolute;
      top: 0;
      bottom: 0;
      background: repeating-linear-gradient(
        45deg,
        rgba(239, 108, 0, 0.26),
        rgba(239, 108, 0, 0.26) 4px,
        rgba(239, 108, 0, 0.09) 4px,
        rgba(239, 108, 0, 0.09) 8px
      );
      pointer-events: auto;
    }

    .gantt-bar.history {
      top: 4px;
      bottom: 4px;
      z-index: 1;
      background: linear-gradient(180deg, #2e7d32, #1b5e20);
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
      position: relative;
      height: clamp(300px, 50vh, 520px);
      padding: 0;
      overflow: hidden;
      touch-action: none;
    }

    .layout-svg {
      display: block;
      width: 100%;
      height: 100%;
      cursor: default;
      user-select: none;
    }

    .layout-wrap.zoomed .layout-svg {
      cursor: grab;
    }

    .layout-wrap.panning .layout-svg {
      cursor: grabbing;
    }

    .layout-toolbar {
      position: absolute;
      top: 8px;
      right: 8px;
      display: flex;
      align-items: center;
      gap: 2px;
      padding: 3px;
      border: 1px solid var(--divider-color, #e0e0e0);
      border-radius: 8px;
      background: var(--card-background-color, #fff);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);
    }

    .layout-toolbar button {
      border-color: transparent;
      background: transparent;
    }

    .layout-toolbar button:hover:not(:disabled) {
      border-color: transparent;
      background: var(--secondary-background-color, #f5f5f5);
    }

    .layout-zoom-label {
      min-width: 38px;
      font-size: 11px;
      font-variant-numeric: tabular-nums;
      text-align: center;
      color: var(--secondary-text-color, #616161);
    }

    .hydraulic-svg {
      display: block;
      width: 100%;
      min-width: 420px;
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
      padding: 3px 8px;
      border-radius: 999px;
      border: 1px solid var(--divider-color, #e0e0e0);
      background: var(--card-background-color, #fff);
      color: var(--secondary-text-color, #616161);
      font-size: 12px;
      font-weight: 500;
      line-height: 1.4;
    }

    .hydraulic-legend-item:hover:not(:disabled) {
      border-color: var(--primary-color, #03a9f4);
    }

    .hydraulic-legend-item.off {
      opacity: 0.45;
      background: var(--secondary-background-color, #f5f5f5);
    }

    .hydraulic-legend-item.off .hydraulic-legend-icon {
      filter: grayscale(1);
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

    .drag-handle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: 0 0 auto;
      width: 20px;
      height: 28px;
      border-radius: 4px;
      color: var(--disabled-text-color, #b3b3b3);
      cursor: grab;
      user-select: none;
    }

    .drag-handle:hover {
      color: var(--secondary-text-color, #727272);
      background: var(--secondary-background-color, rgba(0, 0, 0, 0.05));
    }

    .drag-handle:active {
      cursor: grabbing;
    }

    .drag-handle svg {
      display: block;
      pointer-events: none;
    }

    .step-leaf.dragging,
    .step-group.dragging,
    .card.dragging,
    .subcard.dragging {
      opacity: 0.55;
    }

    .step-leaf.drop-before,
    .step-group.drop-before,
    .card.drop-before,
    .subcard.drop-before {
      box-shadow: 0 -4px 0 -1px var(--primary-color, #03a9f4);
    }

    .step-leaf.drop-after,
    .step-group.drop-after,
    .card.drop-after,
    .subcard.drop-after {
      box-shadow: 0 4px 0 -1px var(--primary-color, #03a9f4);
    }

    .card.reorderable,
    .subcard.reorderable {
      position: relative;
    }

    .card.reorderable {
      padding-left: 42px;
    }

    .subcard.reorderable {
      padding-left: 36px;
    }

    .card-title > .reorder-handle {
      position: absolute;
      top: 50%;
      left: 8px;
      width: 20px;
      height: 28px;
      margin: 0;
      transform: translateY(-50%);
    }

    .subcard .card-title > .reorder-handle {
      left: 6px;
    }

    .step-leaf.drop-inside,
    .step-group.drop-inside {
      outline: 2px dashed var(--primary-color, #03a9f4);
      outline-offset: 2px;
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
      display: flex;
      align-items: stretch;
      gap: 10px;
      border: 1px solid var(--divider-color, #d0d0d0);
      border-left: 3px solid #6a1b9a;
      border-radius: 8px;
      padding: 10px;
      background: var(--secondary-background-color, rgba(0, 0, 0, 0.015));
    }

    .step-group-gutter {
      display: flex;
      align-items: center;
      justify-content: center;
      flex: 0 0 20px;
    }

    .step-group-body {
      display: flex;
      flex-direction: column;
      flex: 1 1 auto;
      min-width: 0;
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
      cursor: pointer;
      user-select: none;
    }

    .step-kind-toggle {
      gap: 8px;
      min-height: 28px;
      padding: 4px 12px;
      border: 1px solid transparent;
      font: inherit;
      font-size: 12px;
      font-weight: 600;
      line-height: 1;
      cursor: pointer;
    }

    .step-kind-toggle:hover {
      filter: brightness(0.94);
    }

    .step-kind-toggle:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: 2px;
    }

    .step-kind-toggle svg {
      display: block;
      flex: 0 0 auto;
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

      .field.wide {
        grid-column: 1 / -1;
      }
    }
  `, customElements.get("irrigate-configurator") || customElements.define("irrigate-configurator", el);
export { el as IrrigateConfigurator };
