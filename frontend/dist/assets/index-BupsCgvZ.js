const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/HomePage-TvLceTYH.js","assets/react-CbYvK03U.js","assets/checkpoint-phone-DxACdTu4.js","assets/circle-check-CPvsyihO.js","assets/pdf-D5p_qZ42.js","assets/LoginPage-DOXR-bp6.js","assets/circle-alert-SKX-MLCM.js","assets/eye-D6vQGRbX.js","assets/UploadPage-DCB_551x.js","assets/download-D_42hoZG.js","assets/PredictionPage-BmZYo9Vt.js","assets/PerformancePage-DA7-iRFX.js","assets/refresh-cw-CmXqOOdt.js","assets/AnalyticsPage-CZWRW201.js","assets/charts-CN-3QKS9.js"])))=>i.map(i=>d[i]);
import{a as V,b as D,r as o,u as I,d as T,N as v,O as q,L as H,B as F,e as B,f as m,h as E}from"./react-CbYvK03U.js";import{_ as y}from"./pdf-D5p_qZ42.js";(function(){const r=document.createElement("link").relList;if(r&&r.supports&&r.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))l(s);new MutationObserver(s=>{for(const i of s)if(i.type==="childList")for(const d of i.addedNodes)d.tagName==="LINK"&&d.rel==="modulepreload"&&l(d)}).observe(document,{childList:!0,subtree:!0});function n(s){const i={};return s.integrity&&(i.integrity=s.integrity),s.referrerPolicy&&(i.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?i.credentials="include":s.crossOrigin==="anonymous"?i.credentials="omit":i.credentials="same-origin",i}function l(s){if(s.ep)return;s.ep=!0;const i=n(s);fetch(s.href,i)}})();var b={exports:{}},j={};/**
 * @license React
 * react-jsx-runtime.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var _;function U(){if(_)return j;_=1;var t=V(),r=Symbol.for("react.element"),n=Symbol.for("react.fragment"),l=Object.prototype.hasOwnProperty,s=t.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner,i={key:!0,ref:!0,__self:!0,__source:!0};function d(p,c,u){var a,h={},x=null,k=null;u!==void 0&&(x=""+u),c.key!==void 0&&(x=""+c.key),c.ref!==void 0&&(k=c.ref);for(a in c)l.call(c,a)&&!i.hasOwnProperty(a)&&(h[a]=c[a]);if(p&&p.defaultProps)for(a in c=p.defaultProps,c)h[a]===void 0&&(h[a]=c[a]);return{$$typeof:r,type:p,key:x,ref:k,props:h,_owner:s.current}}return j.Fragment=n,j.jsx=d,j.jsxs=d,j}var C;function J(){return C||(C=1,b.exports=U()),b.exports}var e=J(),g={},w;function $(){if(w)return g;w=1;var t=D();return g.createRoot=t.createRoot,g.hydrateRoot=t.hydrateRoot,g}var G=$();const N=o.createContext(null);function K({children:t}){const[r,n]=o.useState(null),[l,s]=o.useState(!0),i=o.useCallback(async()=>{try{const u=await fetch("/api/me",{credentials:"include"});if(u.ok){const a=await u.json();n(a.user||null)}else n(null)}catch{n(null)}finally{s(!1)}},[]);o.useEffect(()=>{i()},[i]);const d=async(u,a)=>{const h=await fetch("/api/login",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:u,password:a})}),x=await h.json();if(!h.ok||!x.ok)throw new Error(x.error||"Invalid credentials");return n(x.user),x.user},p=async()=>{try{await fetch("/api/logout",{method:"POST",credentials:"include"})}finally{n(null)}},c=()=>n(null);return e.jsx(N.Provider,{value:{user:r,checking:l,isAuthenticated:!!r,login:d,logout:p,clearSession:c},children:t})}function L(){const t=o.useContext(N);if(!t)throw new Error("useAuth must be used inside AuthProvider");return t}/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const X=t=>t.replace(/([a-z0-9])([A-Z])/g,"$1-$2").toLowerCase(),P=(...t)=>t.filter((r,n,l)=>!!r&&r.trim()!==""&&l.indexOf(r)===n).join(" ").trim();/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var W={xmlns:"http://www.w3.org/2000/svg",width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"};/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Z=o.forwardRef(({color:t="currentColor",size:r=24,strokeWidth:n=2,absoluteStrokeWidth:l,className:s="",children:i,iconNode:d,...p},c)=>o.createElement("svg",{ref:c,...W,width:r,height:r,stroke:t,strokeWidth:l?Number(n)*24/Number(r):n,className:P("lucide",s),...p},[...d.map(([u,a])=>o.createElement(u,a)),...Array.isArray(i)?i:[i]]));/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const f=(t,r)=>{const n=o.forwardRef(({className:l,...s},i)=>o.createElement(Z,{ref:i,iconNode:r,className:P(`lucide-${X(t)}`,l),...s}));return n.displayName=`${t}`,n};/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Q=f("Activity",[["path",{d:"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2",key:"169zse"}]]);/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Y=f("ChartColumn",[["path",{d:"M3 3v16a2 2 0 0 0 2 2h16",key:"c24i48"}],["path",{d:"M18 17V9",key:"2bz60n"}],["path",{d:"M13 17V5",key:"1frdt8"}],["path",{d:"M8 17v-3",key:"17ska0"}]]);/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ee=f("CircleHelp",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3",key:"1u773s"}],["path",{d:"M12 17h.01",key:"p32p05"}]]);/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const te=f("FileSpreadsheet",[["path",{d:"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",key:"1rqfz7"}],["path",{d:"M14 2v4a2 2 0 0 0 2 2h4",key:"tnqrlb"}],["path",{d:"M8 13h2",key:"yr2amv"}],["path",{d:"M14 13h2",key:"un5t4a"}],["path",{d:"M8 17h2",key:"2yhykz"}],["path",{d:"M14 17h2",key:"10kma7"}]]);/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ae=f("House",[["path",{d:"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",key:"5wwlr5"}],["path",{d:"M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",key:"1d0kgt"}]]);/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const re=f("LogOut",[["path",{d:"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4",key:"1uf3rs"}],["polyline",{points:"16 17 21 12 16 7",key:"1gabdz"}],["line",{x1:"21",x2:"9",y1:"12",y2:"12",key:"1uyos4"}]]);/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const se=f("Menu",[["line",{x1:"4",x2:"20",y1:"12",y2:"12",key:"1e0a9i"}],["line",{x1:"4",x2:"20",y1:"6",y2:"6",key:"1owob3"}],["line",{x1:"4",x2:"20",y1:"18",y2:"18",key:"yk5zj1"}]]);/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const A=f("ShieldAlert",[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"M12 8v4",key:"1got3b"}],["path",{d:"M12 16h.01",key:"1drbdi"}]]);/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ne=f("ShieldCheck",[["path",{d:"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",key:"oel41y"}],["path",{d:"m9 12 2 2 4-4",key:"dzmm74"}]]);/**
 * @license lucide-react v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const M=f("X",[["path",{d:"M18 6 6 18",key:"1bl5f8"}],["path",{d:"m6 6 12 12",key:"d8bk6v"}]]),ie=[{to:"/prediction",label:"Check Single Order",subtitle:"Score 1 transaction & see drivers",icon:A},{to:"/upload",label:"Scan CSV Dataset",subtitle:"Upload & score orders in bulk",icon:te},{to:"/performance",label:"Model Accuracy",subtitle:"Precision, recall & matrices",icon:Q},{to:"/chart",label:"Visual Charts",subtitle:"Class balance & feature plots",icon:Y}],oe=[{title:"1. Check a Single Order",text:"Use a 1-click preset or enter order amount, account age, and address match to see an instant Safe or Fraudulent verdict, why the model scored it that way, and download a PDF report."},{title:"2. Scan a CSV Dataset",text:"Drop your own CSV or load a sample file to preview rows, run bulk fraud scanning across all orders, inspect individual flagged rows, and export the scored CSV."},{title:"3. Review Accuracy & Charts",text:"Compare StackingClassifier vs. XGBClassifier precision, recall, confusion matrices, and dataset plots."}];function S({user:t,onLogout:r,onClose:n}){return e.jsxs("aside",{className:"sidebar",children:[e.jsxs("div",{className:"sidebar-top",children:[e.jsxs(H,{to:"/",className:"brand",children:[e.jsx("span",{className:"brand-mark",children:e.jsx(ne,{size:21,"aria-hidden":"true"})}),e.jsxs("span",{children:["FraudGuard ML",e.jsx("small",{children:"Order Safety Center"})]})]}),n&&e.jsx("button",{type:"button",autoFocus:!0,onClick:n,className:"btn btn-icon","aria-label":"Close navigation menu",children:e.jsx(M,{size:18,"aria-hidden":"true"})})]}),e.jsxs("nav",{"aria-label":"Primary dashboard navigation",children:[e.jsxs(v,{to:"/",children:[e.jsx(ae,{size:18,"aria-hidden":"true"}),"Home Overview"]}),e.jsx("p",{children:"Fraud Tools"}),ie.map(({to:l,label:s,subtitle:i,icon:d})=>e.jsxs(v,{to:l,children:[e.jsx(d,{size:18,"aria-hidden":"true"}),s,e.jsx("small",{children:i})]},l))]}),e.jsxs("div",{className:"sidebar-user",children:[e.jsx("span",{className:"sidebar-avatar","aria-hidden":"true",children:((t==null?void 0:t.username)||"A").slice(0,2)}),e.jsxs("div",{children:[e.jsx("strong",{children:(t==null?void 0:t.username)||"admin"}),e.jsx("small",{children:(t==null?void 0:t.role)||"Risk Analyst"})]}),e.jsxs("button",{type:"button",onClick:r,className:"btn",children:[e.jsx(re,{size:16,"aria-hidden":"true"}),"Sign Out"]})]})]})}function le(){const[t,r]=o.useState(!1),[n,l]=o.useState(!1),s=o.useRef(null),{user:i,logout:d}=L(),p=I(),c=T();o.useEffect(()=>{r(!1)},[c.pathname]),o.useEffect(()=>{if(!t)return;const a=h=>{h.key==="Escape"&&r(!1)};return window.addEventListener("keydown",a),()=>window.removeEventListener("keydown",a)},[t]),o.useEffect(()=>{const a=s.current;a&&(n&&!a.open?a.showModal():!n&&a.open&&a.close())},[n]);const u=async()=>{await d(),p("/login")};return e.jsxs("div",{className:"app-shell",children:[e.jsx(S,{user:i,onLogout:u}),t&&e.jsx("div",{className:"drawer",role:"dialog","aria-modal":"true","aria-label":"Navigation menu",onClick:a=>{a.target===a.currentTarget&&r(!1)},children:e.jsx(S,{user:i,onLogout:u,onClose:()=>r(!1)})}),e.jsxs("div",{children:[e.jsxs("header",{className:"app-bar",children:[e.jsx("button",{type:"button",onClick:()=>r(!0),className:"btn btn-icon app-menu-btn","aria-label":"Open navigation menu",children:e.jsx(se,{size:18,"aria-hidden":"true"})}),e.jsx("span",{className:"app-status",children:"Models online & ready"}),e.jsxs("button",{type:"button",onClick:()=>l(!0),className:"btn app-help-btn",children:[e.jsx(ee,{size:16,"aria-hidden":"true"}),e.jsx("span",{children:"How it works"})]}),e.jsxs(v,{to:"/prediction",className:"btn app-check-link",children:[e.jsx(A,{size:16,"aria-hidden":"true"}),"Check Order"]})]}),e.jsx("main",{className:"app-main",children:e.jsx("div",{className:"app-content",children:e.jsx(q,{})})})]}),e.jsxs("dialog",{ref:s,onClose:()=>l(!1),className:"dialog","aria-labelledby":"guide-heading",children:[e.jsxs("div",{className:"dialog-head",children:[e.jsx("h2",{id:"guide-heading",children:"Quick User Guide"}),e.jsx("button",{type:"button",onClick:()=>l(!1),"aria-label":"Close guide",className:"btn btn-icon",children:e.jsx(M,{size:18,"aria-hidden":"true"})})]}),e.jsx("ol",{className:"guide-steps",children:oe.map(({title:a,text:h})=>e.jsxs("li",{children:[e.jsx("strong",{children:a}),e.jsx("p",{children:h})]},a))}),e.jsx("button",{type:"button",onClick:()=>l(!1),className:"btn btn-primary",children:"Got it"})]})]})}const R=o.lazy(()=>y(()=>import("./HomePage-TvLceTYH.js"),__vite__mapDeps([0,1,2,3,4]))),ce=o.lazy(()=>y(()=>import("./LoginPage-DOXR-bp6.js"),__vite__mapDeps([5,1,2,6,7,4]))),de=o.lazy(()=>y(()=>import("./UploadPage-DCB_551x.js"),__vite__mapDeps([8,1,6,9,7,3,4]))),ue=o.lazy(()=>y(()=>import("./PredictionPage-BmZYo9Vt.js"),__vite__mapDeps([10,1,4,6,3,9]))),he=o.lazy(()=>y(()=>import("./PerformancePage-DA7-iRFX.js"),__vite__mapDeps([11,1,6,12,4]))),O=o.lazy(()=>y(()=>import("./AnalyticsPage-CZWRW201.js"),__vite__mapDeps([13,1,6,12,14,4])));function z({label:t="Loading view..."}){return e.jsx("div",{className:"page-loader",children:t})}function pe({children:t}){const{isAuthenticated:r,checking:n}=L();return n?e.jsx(z,{label:"Verifying session..."}):r?t:e.jsx(E,{to:"/login",replace:!0})}function me(){return e.jsx(K,{children:e.jsx(F,{children:e.jsx(o.Suspense,{fallback:e.jsx(z,{}),children:e.jsxs(B,{children:[e.jsx(m,{path:"/",element:e.jsx(R,{})}),e.jsx(m,{path:"/index",element:e.jsx(R,{})}),e.jsx(m,{path:"/login",element:e.jsx(ce,{})}),e.jsxs(m,{element:e.jsx(pe,{children:e.jsx(le,{})}),children:[e.jsx(m,{path:"/upload",element:e.jsx(de,{})}),e.jsx(m,{path:"/prediction",element:e.jsx(ue,{})}),e.jsx(m,{path:"/performance",element:e.jsx(he,{})}),e.jsx(m,{path:"/chart",element:e.jsx(O,{})}),e.jsx(m,{path:"/analytics",element:e.jsx(O,{})})]}),e.jsx(m,{path:"*",element:e.jsx(E,{to:"/",replace:!0})})]})})})})}G.createRoot(document.getElementById("root")).render(e.jsx(o.StrictMode,{children:e.jsx(me,{})}));export{Q as A,Y as C,te as F,re as L,se as M,ne as S,M as X,A as a,f as c,e as j,L as u};
