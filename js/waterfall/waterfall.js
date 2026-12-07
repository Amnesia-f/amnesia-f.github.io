/*!
--------------------------------
Waterfall.js
--------------------------------
+ https://github.com/raphamorim/waterfall
+ version 1.0.0
+ Copyright 2015 Raphael Amorim
+ Licensed under the MIT license
+ Documentation: https://github.com/raphamorim/waterfall
*/
function waterfall(t){"string"==typeof t&&(t=document.querySelector(t));var e=[].map.call(t.children,(function(t){return t.style.position="absolute",t}));function n(t,e){var n=window.getComputedStyle(e);return parseFloat(n["margin"+t])||0}function r(t){return t+"px"}function o(t){return parseFloat(t.style.left)}function l(t){return t.clientWidth}function i(t){return function(t){return parseFloat(t.style.top)}(t)+function(t){return t.clientHeight}(t)+n("Bottom",t)}function u(t){return o(t)+l(t)+n("Right",t)}function a(t){t=t.sort((function(t,e){return i(t)===i(e)?o(e)-o(t):i(e)-i(t)}))}t.style.position="relative";var s=[];e.length&&(e[0].style.top="0px",e[0].style.left=r(n("Left",e[0])),s.push(e[0]));for(var f=1;f<e.length;f++){var p=e[f-1],c=e[f];if(!(u(p)+l(c)<=l(t)))break;c.style.top=p.style.top,c.style.left=r(u(p)+n("Left",c)),s.push(c)}for(;f<e.length;f++){a(s);c=e[f];var y=s.pop();c.style.top=r(i(y)+n("Top",c)),c.style.left=r(o(y)),s.push(c)}a(s);var d=s[0];t.style.height=r(i(d)+n("Bottom",d));var v=l(t);function h(e){l(t)!=v&&(e.target.removeEventListener(e.type,h),waterfall(t))}window.addEventListener?window.addEventListener("resize",h):document.body.onresize=h}window.__wfGallery=waterfall;