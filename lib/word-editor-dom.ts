export type EditorRunStyles=Partial<Pick<CSSStyleDeclaration,"fontFamily"|"fontSize"|"fontWeight"|"fontStyle"|"color"|"backgroundColor"|"textDecoration"|"textDecorationLine"|"textDecorationStyle"|"textDecorationColor"|"textDecorationThickness"|"verticalAlign"|"fontVariant"|"textTransform"|"opacity"|"letterSpacing"|"display"|"transform"|"transformOrigin"|"position"|"top"|"fontKerning"|"webkitTextStroke"|"textShadow">>;

// A COLLAPSED range (just a cursor, no real selection -- the common case
// for "click into a paragraph, then open the Line Spacing/Paragraph
// dialog") must resolve to exactly the one block the cursor is actually
// in. Range.intersectsNode() is designed for genuine spanning selections
// and is well documented to be ambiguous right at a block boundary --
// browsers can report a collapsed cursor as intersecting BOTH the block
// it's in and its neighbor, which silently applied paragraph-level
// formatting (line spacing, alignment, indent, shading) to an unrelated
// adjacent paragraph the admin never touched. Walking up from the range's
// own container to the block that's a direct child of the editor sidesteps
// that ambiguity entirely -- a collapsed cursor can only ever be inside
// one such block. A real (non-collapsed) selection still uses
// intersectsNode, which is the correct check for "every block this
// selection actually spans".
// Real reported bug (EFFICIENCY TEST 2): a border, shading, indent or spacing
// set on a bulleted/numbered paragraph was applied to the whole <ul>/<ol> --
// every item in the list got it on screen, and since a saved document stores
// each list item as its own block, the setting then vanished on save. Word
// formats list paragraphs one by one; so do these tools now: a list among the
// selected blocks is replaced by the items of it that the selection covers
// (an item only touched at its very edge does not count, as for paragraphs).
export function expandListBlocks(blocks:HTMLElement[],range:Range|null):HTMLElement[]{
 return blocks.flatMap(block=>{
  if(block.tagName!=="UL"&&block.tagName!=="OL")return[block];
  const items=[...block.querySelectorAll(":scope > li")]as HTMLElement[];
  if(!range)return items;
  // compareBoundaryPoints how: 0 START_TO_START, 1 START_TO_END, 2 END_TO_END, 3 END_TO_START.
 const document=block.ownerDocument;
  const touched=items.filter(item=>{
   if(range.collapsed)return item.contains(range.startContainer);
   if(!range.intersectsNode(item))return false;
   const inside=document.createRange();inside.selectNodeContents(item);
   if(range.compareBoundaryPoints(1,inside)<=0)return false;
   if(range.compareBoundaryPoints(3,inside)>=0)return false;
   const overlap=document.createRange();
   overlap.setStart(...(range.compareBoundaryPoints(0,inside)>0?[range.startContainer,range.startOffset]as const:[item,0]as const));
   overlap.setEnd(...(range.compareBoundaryPoints(2,inside)<0?[range.endContainer,range.endOffset]as const:[item,item.childNodes.length]as const));
   return overlap.toString().length>0||items.length===1;
  });
  return touched.length?touched:items;
 });
}
export function selectedEditorBlocks(editor:HTMLElement,range:Range){
 if(range.collapsed){
  let node:Node|null=range.startContainer;
  while(node&&node.parentNode!==editor)node=node.parentNode;
  // nodeType===1, not `instanceof HTMLElement` -- this file also runs
  // under plain Node.js test environments (happy-dom) where the global
  // `HTMLElement` constructor isn't the same one happy-dom's nodes are
  // instances of.
  return node&&node.nodeType===1?[node as HTMLElement]:[];
 }
 const blocks=[...editor.children].filter((node):node is HTMLElement=>node.nodeType===1&&range.intersectsNode(node))as HTMLElement[];
 // Real reported bug: triple-clicking a paragraph selects it up to offset 0
 // of the NEXT paragraph (a browser selection quirk), so line spacing,
 // indents and every other paragraph-level setting also landed on the
 // paragraph below -- in a real Model Answer, settings meant for one
 // paragraph ended up on its neighbour. A first or last block the range
 // only touches at its edge, with none of its text selected, is not part of
 // the selection (an empty paragraph still counts once the range reaches
 // into it), and at least one block always remains.
 if(blocks.length>1){
  const document=editor.ownerDocument;
  const last=blocks[blocks.length-1];
  const tail=document.createRange();tail.setStart(last,0);tail.setEnd(range.endContainer,range.endOffset);
  if(!tail.toString()&&(tail.collapsed||last.textContent!==""))blocks.pop();
 }
 if(blocks.length>1){
  const document=editor.ownerDocument;
  const first=blocks[0];
  const head=document.createRange();head.setStart(range.startContainer,range.startOffset);head.setEnd(first,first.childNodes.length);
  if(!head.toString()&&(head.collapsed||first.textContent!==""))blocks.shift();
 }
 return blocks;
}

// Real reported bug, reproduced via a genuinely graded Word Efficiency
// attempt: triple-clicking a whole paragraph (the natural way to answer
// "Apply this effect to paragraph N") then applying underline/color/
// Format Painter produced a range whose end boundary sat at the very
// START of the NEXT top-level block (a browser triple-click selection
// commonly ends there, not at the last character of the clicked
// paragraph). range.surroundContents() doesn't reject that as
// out-of-bounds -- it happily swallows the next block (or a boundary-
// adjacent clone of it, sometimes emptied) INSIDE the new wrapper span
// instead of leaving it as a sibling. Confirmed live: an "Apply Underline
// to paragraph 6" answer produced a duplicate, emptied clone of the very
// next list item, nested inside the new span -- invisible on screen, but
// it corrupts the block structure every downstream auto-grading rule
// (and every later question targeting a later paragraph) depends on.
// Clamping the range's end boundary to the end of whichever block-level
// element (p/li/table/figure/hr -- the same tag set makeBlock() itself
// treats as a block) the SELECTION STARTED in keeps surroundContents/
// extractContents operating on a range guaranteed to stay within that one
// block, since every caller of this function only ever means "the one
// block the user selected", never a run spilling into the next one.
const BLOCK_TAGS=new Set(["P","LI","TABLE","FIGURE","HR"]);
function clampRangeToStartBlock(range:Range):Range{
 let node:Node|null=range.startContainer;
 while(node&&!(node.nodeType===1&&BLOCK_TAGS.has((node as Element).tagName)))node=node.parentNode;
 if(!node||(node as Element).contains(range.endContainer))return range;
 const clamped=range.cloneRange();
 clamped.setEnd(node,node.childNodes.length);
 return clamped;
}
// Real reported bug: choosing a font or size in the Font dialog changed
// nothing on screen or in the saved document. Every run of a Working Matter
// paragraph carries its own inline font-family/font-size (and Bold/Italic/
// colour leave <b>/<i>/<font> or inline styles), and the dialog wraps the
// selection in an OUTER span -- which loses to every inner style. After
// wrapping, the properties the dialog actually set are cleared from
// everything inside the new span, so the dialog's choice is what applies,
// exactly as in Word.
export function clearInnerRunStyles(span:HTMLElement,properties:string[],options:{unwrapBold?:boolean;unwrapItalic?:boolean}={}){
 const kebab=(name:string)=>name.replace(/[A-Z]/g,letter=>`-${letter.toLowerCase()}`);
 for(const element of [...span.querySelectorAll("*")]as HTMLElement[]){
  for(const property of properties)element.style?.removeProperty(kebab(property));
  if(element.tagName==="FONT"){
   if(properties.includes("fontFamily"))element.removeAttribute("face");
   if(properties.includes("fontSize"))element.removeAttribute("size");
   if(properties.includes("color"))element.removeAttribute("color");
  }
  if(element.getAttribute("style")==="")element.removeAttribute("style");
  const unwrap=(options.unwrapBold&&/^(B|STRONG)$/.test(element.tagName))||(options.unwrapItalic&&/^(I|EM)$/.test(element.tagName));
  if(unwrap)element.replaceWith(...element.childNodes);
 }
}
// Font dialog: when Strikethrough / Double strikethrough was changed, the old
// strikethrough on the selection is taken off first (the new choice is then
// applied around it). Unticking Double strikethrough used to leave it in place:
// the dialog only wrapped the text in a new span, and the inner span still drew
// the double line (Hindi Word Test 21 Q10, "remove the double strikethrough").
// Two places hold it: elements inside the selection (cleared), and -- when only
// part of a run is selected -- the run's own span around it. A CSS line drawn by
// an outer element cannot be switched off from inside, so that span is split
// into before / selection / after, and only the selection's part loses the line.
// An underline on the same element is kept.
const STRIKE_TAGS=/^(S|STRIKE|DEL)$/;
const STRIKE_STOP=/^(P|LI|TD|TH|DIV|H[1-6]|BLOCKQUOTE|HEADER|FOOTER|SECTION|ARTICLE|BODY)$/;
function hasStrike(element:HTMLElement){
 return STRIKE_TAGS.test(element.tagName)||element.dataset?.doubleStrike==="true"||(element.style?.textDecorationLine||"").includes("line-through")||(element.style?.textDecoration||"").includes("line-through");
}
function stripStrike(element:HTMLElement){
 const wasDouble=element.dataset?.doubleStrike==="true";
 delete element.dataset?.doubleStrike;
 const line=element.style?.textDecorationLine||"";
 const shorthand=element.style?.textDecoration||"";
 if(line.includes("line-through")||shorthand.includes("line-through")){
  const keep=(line||shorthand).split(/\s+/).filter(token=>token==="underline"||token==="overline");
  const style=element.style.textDecorationStyle,color=element.style.textDecorationColor;
  element.style.removeProperty("text-decoration");
  // The "double" of a double strikethrough belongs to the strike line, not to an underline kept here.
  if(keep.length){element.style.textDecorationLine=keep.join(" ");if(style&&!(style==="double"&&(wasDouble||!keep.includes("underline"))))element.style.textDecorationStyle=style;if(color&&!/^currentcolor$/i.test(color))element.style.textDecorationColor=color}
 }
 if(element.getAttribute("style")==="")element.removeAttribute("style");
}
export function clearInnerStrike(span:HTMLElement){
 for(const element of [...span.querySelectorAll("*")]as HTMLElement[]){
  if(STRIKE_TAGS.test(element.tagName)){element.replaceWith(...element.childNodes);continue}
  stripStrike(element);
 }
 // The run's span around a partly selected run (see above).
 for(let guard=0;guard<20;guard++){
  let outer:HTMLElement|null=null;
  for(let at=span.parentElement;at&&!STRIKE_STOP.test(at.tagName)&&at.getAttribute("contenteditable")!=="true";at=at.parentElement)if(hasStrike(at)){outer=at;break}
  if(!outer)return;
  let child:Node=span;while(child.parentNode!==outer)child=child.parentNode!;
  const before=outer.cloneNode(false)as HTMLElement,middle=outer.cloneNode(false)as HTMLElement,after=outer.cloneNode(false)as HTMLElement;
  let seen=false;
  for(const node of [...outer.childNodes]){if(node===child){middle.append(node);seen=true}else(seen?after:before).append(node)}
  if(STRIKE_TAGS.test(middle.tagName)){const plain=document.createElement("span");plain.append(...middle.childNodes);outer.replaceWith(...[before,plain,after].filter(part=>part===plain||part.textContent!==""));continue}
  stripStrike(middle);
  outer.replaceWith(...[before,middle,after].filter(part=>part===middle||part.textContent!==""));
 }
}
// Font dialog > Underline style "(none)" (or a new underline style): an underline already on the text
// inside the new span -- or on a run around it -- has to go, because CSS draws an element's underline
// through every descendant and a child's "text-decoration: none" cannot cancel it. Real report (Live
// Exam 14, Hindi Word Test 21 Q13): students removed the table column's underline with the Font dialog,
// the column stayed underlined and the answer was marked wrong.
const UNDERLINE_TAGS=/^(U|INS)$/;
function hasUnderline(element:HTMLElement){
 return UNDERLINE_TAGS.test(element.tagName)||(element.style?.textDecorationLine||"").includes("underline")||(element.style?.textDecoration||"").includes("underline");
}
function stripRunUnderline(element:HTMLElement){
 for(const key of ["underlineStyle","underlineColor","underlineThickness","underlineWordsOnly"])delete element.dataset?.[key];
 const line=element.style?.textDecorationLine||"",shorthand=element.style?.textDecoration||"";
 if(line.includes("underline")||shorthand.includes("underline")){
  const keep=(line||shorthand).split(/\s+/).filter(token=>token==="line-through"||token==="overline");
  const style=element.style.textDecorationStyle,color=element.style.textDecorationColor;
  element.style.removeProperty("text-decoration");element.style.removeProperty("text-decoration-thickness");element.style.removeProperty("text-underline-offset");
  // A strikethrough kept here keeps its own look (double strike is the strike's "double").
  if(keep.length){element.style.textDecorationLine=keep.join(" ");if(style&&element.dataset?.doubleStrike==="true")element.style.textDecorationStyle=style;if(color&&!/^currentcolor$/i.test(color)&&element.dataset?.doubleStrike==="true")element.style.textDecorationColor=color}
 }
 if(element.getAttribute("style")==="")element.removeAttribute("style");
}
export function clearInnerUnderline(span:HTMLElement){
 for(const element of [...span.querySelectorAll("*")]as HTMLElement[]){
  if(UNDERLINE_TAGS.test(element.tagName)){element.replaceWith(...element.childNodes);continue}
  stripRunUnderline(element);
 }
 for(let guard=0;guard<20;guard++){
  let outer:HTMLElement|null=null;
  for(let at=span.parentElement;at&&!STRIKE_STOP.test(at.tagName)&&at.getAttribute("contenteditable")!=="true";at=at.parentElement)if(hasUnderline(at)){outer=at;break}
  if(!outer)return;
  // Split every level from the span up to the underlined run, so only the span's own text leaves it
  // (the run may hold the span inside another run, e.g. the font span around a whole paragraph).
  let child:Node=span;
  for(let at=span.parentElement!;;){
   const before=at.cloneNode(false)as HTMLElement,middle=at.cloneNode(false)as HTMLElement,after=at.cloneNode(false)as HTMLElement;
   let seen=false;
   for(const node of [...at.childNodes]){if(node===child){middle.append(node);seen=true}else(seen?after:before).append(node)}
   const done=at===outer;
   let kept:HTMLElement=middle;
   if(done){if(UNDERLINE_TAGS.test(middle.tagName)){kept=document.createElement("span");kept.append(...middle.childNodes)}else stripRunUnderline(middle)}
   const parent=at.parentElement!;
   at.replaceWith(...[before,kept,after].filter(part=>part===kept||part.textContent!==""));
   if(done)break;
   child=kept;at=parent;
  }
 }
}
// A selection that runs across table cells (a whole row, say) must never be
// wrapped in ONE span: surroundContents/extractContents would pull the cells'
// text out of the table and into the first cell, destroying it. Each cell's
// part of the selection is wrapped on its own instead, exactly as Word applies
// formatting cell by cell. `spans` lists every span created; `span` is the first.
export function wrapEditorRange(range:Range,styles:EditorRunStyles,attributes:Record<string,string>={}):{span:HTMLElement;spans:HTMLElement[];range:Range}|null{
 if(range.collapsed)return null;
 const document=range.startContainer.ownerDocument;if(!document)return null;
 const cellOf=(node:Node)=>(node.nodeType===1?node as Element:node.parentElement)?.closest("td,th")??null;
 const startCell=cellOf(range.startContainer),endCell=cellOf(range.endContainer);
 if(startCell!==endCell||(startCell===null&&rangeTouchesCells(range))){
  const root=range.commonAncestorContainer.nodeType===1?range.commonAncestorContainer as Element:range.commonAncestorContainer.parentElement;
  // The paragraphs selected outside the table are wrapped too, each on its own, in document order
  // (Ctrl+A or "NOTICE के बाद से अंत तक" over paragraphs and a table used to change only the table:
  // Word Practice task 7, 7 Dec 2026).
  const cells=root?[...root.querySelectorAll("td,th,p,li")].filter(unit=>range.intersectsNode(unit)&&(/^T[DH]$/.test(unit.tagName)||(!unit.closest("td,th")&&!unit.querySelector("p,li,td,th")))):[];
  const spans:HTMLElement[]=[];
  for(const cell of cells){
   const part=document.createRange();part.selectNodeContents(cell);
   if(cell.contains(range.startContainer))part.setStart(range.startContainer,range.startOffset);
   if(cell.contains(range.endContainer))part.setEnd(range.endContainer,range.endOffset);
   if(part.collapsed||!part.toString())continue;
   const wrapped=wrapSingleEditorRange(part,styles,attributes);if(wrapped)spans.push(wrapped.span);
  }
  if(!spans.length)return null;
  const selected=document.createRange();selected.setStartBefore(spans[0]);selected.setEndAfter(spans[spans.length-1]);
  return{span:spans[0],spans,range:selected};
 }
 // A selection over several paragraphs: each paragraph's part is wrapped on its own, as for cells above.
 // (One wrapper is clamped to the paragraph the selection starts in, so Underline, Outline or a Font
 // dialog change over three selected paragraphs used to reach only the first.)
 const blockOf=(node:Node)=>(node.nodeType===1?node as Element:node.parentElement)?.closest("p,li")??null;
 const startBlock=blockOf(range.startContainer),endBlock=blockOf(range.endContainer);
 if(startBlock&&endBlock&&startBlock!==endBlock){
  const root=range.commonAncestorContainer.nodeType===1?range.commonAncestorContainer as Element:range.commonAncestorContainer.parentElement;
  const blocks=root?[...root.querySelectorAll("p,li")].filter(block=>range.intersectsNode(block)&&!block.querySelector("p,li")):[];
  const spans:HTMLElement[]=[];
  for(const block of blocks){
   const part=document.createRange();part.selectNodeContents(block);
   if(block.contains(range.startContainer))part.setStart(range.startContainer,range.startOffset);
   if(block.contains(range.endContainer))part.setEnd(range.endContainer,range.endOffset);
   if(part.collapsed||!part.toString())continue;
   const wrapped=wrapSingleEditorRange(part,styles,attributes);if(wrapped)spans.push(wrapped.span);
  }
  if(spans.length){const selected=document.createRange();selected.setStartBefore(spans[0]);selected.setEndAfter(spans[spans.length-1]);return{span:spans[0],spans,range:selected}}
 }
 const wrapped=wrapSingleEditorRange(range,styles,attributes);
 return wrapped?{...wrapped,spans:[wrapped.span]}:null;
}
function rangeTouchesCells(range:Range){const root=range.commonAncestorContainer;return root.nodeType===1&&[...(root as Element).querySelectorAll("td,th")].some(cell=>range.intersectsNode(cell))}
function wrapSingleEditorRange(range:Range,styles:EditorRunStyles,attributes:Record<string,string>={}){if(range.collapsed)return null;const document=range.startContainer.ownerDocument;if(!document)return null;const safeRange=clampRangeToStartBlock(range);const span=document.createElement("span");// Skip unset styles: assigning undefined writes the text "undefined", which for font-family is a real (missing) font name.
Object.assign(span.style,Object.fromEntries(Object.entries(styles).filter(([,value])=>value!==undefined&&value!==null)));for(const[name,value]of Object.entries(attributes))span.dataset[name]=value;try{safeRange.surroundContents(span)}catch{span.append(safeRange.extractContents());safeRange.insertNode(span)}const selected=document.createRange();selected.selectNodeContents(span);return{span,range:selected}}

export function applyParagraphStyle(blocks:HTMLElement[],styles:Partial<Pick<CSSStyleDeclaration,"textAlign"|"marginLeft"|"marginRight"|"lineHeight"|"marginTop"|"marginBottom"|"backgroundColor"|"border">>){for(const block of blocks)Object.assign(block.style,styles);return blocks.length>0}

export function snapshotPaintStyle(style:CSSStyleDeclaration):EditorRunStyles{return{fontWeight:style.fontWeight,fontStyle:style.fontStyle,textDecorationLine:style.textDecorationLine,textDecorationStyle:style.textDecorationStyle,fontFamily:style.fontFamily,fontSize:style.fontSize,color:style.color,backgroundColor:style.backgroundColor,verticalAlign:style.verticalAlign}}

export function replaceEditorRangeText(range:Range,value:string){const document=range.startContainer.ownerDocument;if(!document)return null;range.deleteContents();const node=document.createTextNode(value);range.insertNode(node);const selected=document.createRange();selected.selectNodeContents(node);return selected}

export function changeEditorRangeCase(range:Range,mode:"upper"|"lower"|"title"|"sentence"|"toggle"){const source=range.toString();let value=source;if(mode==="upper")value=source.toLocaleUpperCase();else if(mode==="lower")value=source.toLocaleLowerCase();else if(mode==="title")value=source.replace(/\p{L}[\p{L}\p{M}]*/gu,word=>word[0].toLocaleUpperCase()+word.slice(1).toLocaleLowerCase());else if(mode==="sentence")value=source.toLocaleLowerCase().replace(/(^|[.!?]\s+)(\p{L})/gu,(_,prefix,letter)=>prefix+letter.toLocaleUpperCase());else value=[...source].map(character=>character===character.toLocaleUpperCase()?character.toLocaleLowerCase():character.toLocaleUpperCase()).join("");return replaceEditorRangeTextPreservingRuns(range,source,value)}

// replaceEditorRangeText deletes the WHOLE selection and inserts one bare,
// unstyled text node -- correct for Clear Formatting (which means to strip
// styling), catastrophic for Change Case, which should only ever touch
// letter casing. Reproduced live: a real student applied Bold+Italic+
// Underline to a paragraph (Q1 of a real test), then Capitalize Each Word
// to the same paragraph (Q3) -- clearEditorRangeCase's plain-text-node
// replacement silently wiped out all three, and the final submitted
// document had none of them, confirmed via the admin grading view. Since
// case changes never add or remove characters for the modes this editor
// offers, the fix rewrites each intersected text node'S OWN characters in
// place (same node objects, same parent spans) instead of replacing the
// DOM structure -- formatting is simply never touched. Length-changing
// Unicode case folding (e.g. German ß -> SS under toLocaleUpperCase in
// some locales) is the one case where per-node realignment can't work
// exactly right; that falls back to the prior (formatting-losing but at
// least textually correct) plain replacement rather than risk corrupting
// the text.
function replaceEditorRangeTextPreservingRuns(range:Range,source:string,value:string):Range|null{
 const document=range.startContainer.ownerDocument;
 if(!document)return null;
 if(value.length!==source.length)return replaceEditorRangeText(range,value);
 const root=range.commonAncestorContainer;
 const nodes:Text[]=[];
 // A selection inside a single text node has that text node itself as its
 // common ancestor, and a TreeWalker rooted at a text node never yields
 // anything (it only visits descendants) -- the case change silently did
 // nothing for exactly the most common selection, a phrase inside one run.
 if(root.nodeType===3)nodes.push(root as Text);
 else{const walker=document.createTreeWalker(root,4);for(let node=walker.nextNode();node;node=walker.nextNode())if(range.intersectsNode(node))nodes.push(node as Text)}
 // The selection's ends are kept BEFORE the text changes: rewriting a text node moves any live range edge inside it
 // back to the node's start (DOM "replace data"), so after a triple-click + Toggle Case the selection used to end
 // before the paragraph's last run -- only part of the paragraph looked selected, though all of it was changed.
 const startContainer=range.startContainer,startOffset=range.startOffset,endContainer=range.endContainer,endOffset=range.endOffset;
 let cursor=0;
 for(const node of nodes){
  const text=node.textContent??"";
  const startInNode=node===startContainer?startOffset:0;
  const endInNode=node===endContainer?endOffset:text.length;
  if(startInNode>=endInNode)continue;
  const length=endInNode-startInNode;
  node.textContent=text.slice(0,startInNode)+value.slice(cursor,cursor+length)+text.slice(endInNode);
  cursor+=length;
 }
 const selected=document.createRange();
 selected.setStart(startContainer,startOffset);
 selected.setEnd(endContainer,endOffset);
 return selected;
}

export function clearEditorRangeFormatting(range:Range){const value=range.toString(),container=range.commonAncestorContainer,element=(container.nodeType===1?container:container.parentElement)as HTMLElement|null;if(element?.tagName==="SPAN"&&element.textContent===value){const document=element.ownerDocument,node=document.createTextNode(value),selected=document.createRange();element.replaceWith(node);selected.selectNodeContents(node);return selected}return replaceEditorRangeText(range,value)}

export function replaceEditorText(root:HTMLElement,needle:string,replacement:string){if(!needle)return 0;let count=0;const document=root.ownerDocument,walker=document.createTreeWalker(root,4);for(let node=walker.nextNode();node;node=walker.nextNode()){const text=node.textContent??"",parts=text.split(needle);if(parts.length>1){count+=parts.length-1;node.textContent=parts.join(replacement)}}return count}

// A stored CSS length can be in any unit -- most of this app writes "in",
// but some paths (and any pt-native source, like a real .docx import)
// write "pt", and the browser's own getComputedStyle always reports "px".
// A bare Number.parseFloat() on a value like "88.56pt" silently returns
// 88.56 as if it were already inches -- the exact bug already fixed once
// for font size (px taken literally as pt) -- so every place that needs a
// stored length AS INCHES must go through this, never parseFloat directly.
// cm / mm too: PAGE LAYOUT > Indent stores centimetres, and the Paragraph dialog then showed Left 0" for a paragraph
// indented 0.58" (Live Exam 27, 12 Dec 2026).
export function parseInches(raw:string|null|undefined):number{const match=(raw??"").trim().match(/^(-?\d+(?:\.\d+)?)\s*(in|pt|px|cm|mm)?$/i);if(!match)return 0;const amount=Number(match[1]),unit=(match[2]??"in").toLowerCase();return unit==="pt"?amount/72:unit==="px"?amount/96:unit==="cm"?amount/2.54:unit==="mm"?amount/25.4:amount}

export function adjustParagraphIndent(blocks:HTMLElement[],direction:-1|1,stepInches=.25){for(const block of blocks){const inches=parseInches(block.style.marginLeft);block.style.marginLeft=`${Math.max(0,inches+direction*stepInches)}in`}return blocks.length>0}

// Real reported bug: selecting a whole bullet/numbered line the normal way
// (triple-click) and clicking Underline in the word-efficiency editor
// (rich-document-editor.tsx's exec, right after document.execCommand) has
// a Chromium execCommand failure mode distinct from the whole-block-split
// case pruneStrayEmptyBlocks already guards -- confirmed live: it unwraps
// the ENTIRE <ul>/<ol>, turning every sibling <li> into a direct child of
// the editor root instead of staying nested, and replaces the actually-
// selected <li> with a bare formatting <span> that has no list-item-ness
// at all. pruneStrayEmptyBlocks can't catch this -- none of the newly-
// orphaned top-level children are empty, they're the list's own real
// content, so its emptiness check waves them through -- and left alone,
// the list silently stops being one block in the saved document; it
// becomes several, which corrupts position-based grading (every block
// after it shifts by however many items the list had). Rewrap any run of
// top-level <li> elements -- promoting a lone non-<li> element sitting in
// the middle of such a run back into an <li> first, covering the demoted-
// span case -- into a single list, reusing a directly adjacent <ul>/<ol>
// if the run sits right next to one so an existing list's type/marker
// style is preserved rather than split into two lists.
export function reattachOrphanedListItems(root:HTMLElement){
 const document=root.ownerDocument;
 const isOrphanedListMember=(element:Element)=>element.tagName==="LI"||(!/^(P|UL|OL|TABLE|HR|FIGURE|SECTION|HEADER|FOOTER)$/.test(element.tagName)&&(element.textContent??"").trim()!=="");
 const promoteToListItem=(element:HTMLElement)=>{const li=document.createElement("li");li.dataset.listStyle="bullet";element.replaceWith(li);li.appendChild(element);return li};
 for(let guard=0;guard<50;guard++){
  const children=[...root.children];
  const liIndex=children.findIndex(child=>child.tagName==="LI");
  if(liIndex===-1)return;
  let start=liIndex,end=liIndex;
  while(start>0&&isOrphanedListMember(children[start-1]))start--;
  while(end<children.length-1&&isOrphanedListMember(children[end+1]))end++;
  const run=children.slice(start,end+1).map(member=>member.tagName==="LI"?member as HTMLElement:promoteToListItem(member as HTMLElement));
  const before=children[start-1]??null,after=run[run.length-1].nextElementSibling;
  const reuse=before&&/^(UL|OL)$/.test(before.tagName)?before as HTMLElement:after&&/^(UL|OL)$/.test(after.tagName)?after as HTMLElement:null;
  const target=reuse??(()=>{const list=document.createElement("ul");list.dataset.listStyle="bullet";root.insertBefore(list,run[0]);return list})();
  const anchor=target===before?null:target.firstChild;
  for(const item of run)target.insertBefore(item,anchor);
 }
}

// Real reported bug (Word Efficiency auto-grading): a student who underlined a
// paragraph with the toolbar's U button and also made it bold/italic got
// underline:false in the saved snapshot, so the automatic check scored Q1 as 0
// while the teacher, seeing the underline on screen, gave full marks.
// document.execCommand("underline") wraps text in a plain <u>, and with bold and
// italic applied the text node's own parent is a <b>/<i> INSIDE that <u>.
// text-decoration is not an inherited CSS property -- it is painted from the
// ancestor -- so getComputedStyle(parent).textDecoration on that inner element is
// "none", and the snapshot builder (which only looked at the immediate parent,
// plus the gallery's data-underline-style span) lost the underline. Same for
// strikethrough via <s>/<strike>. This walks every ancestor up to the block and
// reports whether an underline or strikethrough is painted over the text, by tag
// (u, ins, s, strike, del) or by an inline text-decoration on any ancestor.
// Real reported bug (EFFICIENCY TEST 2): text highlighted and then given a
// font colour lost its highlight on save -- the colour wraps the text in an
// inner element, and the saved run read the background of the text's
// immediate parent only (backgrounds are not inherited). The nearest
// highlighted ancestor below the paragraph counts; the paragraph's own
// background is paragraph shading, not a highlight; likewise a table cell's
// background (Shading or the table style) is cell shading.
export function inheritedHighlight(textNode:Node,root:Element):string|null{
 for(let element=textNode.parentElement;element&&element!==root;element=element.parentElement){
  if(element.tagName==="TD"||element.tagName==="TH")break; // a cell background is shading, not highlight
  const background=(element as HTMLElement).style?.backgroundColor;
  if(background&&background!=="transparent"&&background!=="rgba(0, 0, 0, 0)")return background;
 }
 return null;
}
export function inheritedTextDecoration(textNode:Node,root:Element):{underline:boolean;strike:boolean;doubleStrike:boolean}{
 let underline=false,strike=false,doubleStrike=false;
 for(let element=textNode.parentElement;element;element=element.parentElement){
  const tag=element.tagName;
  if(tag==="U"||tag==="INS")underline=true;
  if(tag==="S"||tag==="STRIKE"||tag==="DEL")strike=true;
  const style=(element as HTMLElement).style;
  const inline=`${style?.textDecorationLine??""} ${style?.textDecoration??""}`;
  if(inline.includes("underline"))underline=true;
  if(inline.includes("line-through")){strike=true;if(style?.textDecorationStyle==="double"||inline.includes("double"))doubleStrike=true}
  if((element as HTMLElement).dataset?.doubleStrike==="true")doubleStrike=true;
  if(element===root)break;
 }
 return{underline,strike:strike&&!doubleStrike,doubleStrike};
}

// The Underline button is a toggle (like Word): when every character of the selection is already
// underlined the click removes the underline, otherwise it applies one.
export function selectionFullyUnderlined(root: HTMLElement, range: Range): boolean {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let any = false;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!range.intersectsNode(node)) continue;
    const text = node.textContent ?? "";
    const from = node === range.startContainer ? range.startOffset : 0;
    const to = node === range.endContainer ? range.endOffset : text.length;
    if (to <= from || !text.slice(from, to).trim()) continue;
    any = true;
    if (!inheritedTextDecoration(node, root).underline && !node.parentElement?.closest("[data-underline-style]")) return false;
  }
  return any;
}

// Removes every underline (<u> or a styled span) that touches the range. Returns whether anything changed.
export function stripUnderline(root: HTMLElement, range: Range): boolean {
  let touched = false;
  for (const element of Array.from(root.querySelectorAll<HTMLElement>("u,[data-underline-style],[style*='underline']"))) {
    if (!range.intersectsNode(element)) continue;
    if (element.tagName === "U") element.replaceWith(...Array.from(element.childNodes));
    else {
      delete element.dataset.underlineStyle;
      delete element.dataset.underlineColor;
      delete element.dataset.underlineThickness;
      delete element.dataset.underlineWordsOnly;
      element.style.textDecorationLine = element.style.textDecorationLine.replace("underline", "").trim();
      element.style.textDecorationStyle = "";
      element.style.textDecorationColor = "";
      element.style.textDecorationThickness = "";
    }
    touched = true;
  }
  return touched;
}

// Character Scale (Font dialog > Advanced > Scale), drawn as Word draws it. A scaled run is an inline-block stretched
// with scaleX, which cannot break across lines: a whole paragraph at 150% wrapped at its normal width and then ran
// half a page past the right margin (Hindi Word Test 12 Q2, 29 Nov 2026). When every letter of a paragraph has the
// same scale, the paragraph itself now wraps at (its width / scale) and is stretched, so it fills exactly its width and
// wraps line by line; the runs inside are drawn plain. A scale on part of a paragraph keeps the stretched run.
// Only the drawing changes: the scale is saved from data-char-scale on the runs, as before.
const SCALE_BLOCKS = "p,li";
function wholeBlockScale(block: HTMLElement): number | null {
  const walker = block.ownerDocument.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  let scale: number | null = null;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!(node.textContent ?? "").trim()) continue;
    const owner = (node.parentElement?.closest("[data-char-scale]") ?? null) as HTMLElement | null;
    const value = owner && block.contains(owner) ? Number(owner.dataset.charScale) : 100;
    if (!Number.isFinite(value) || value === 100) return null;
    if (scale === null) scale = value; else if (scale !== value) return null;
  }
  return scale;
}
export function layoutCharScale(root: HTMLElement) {
  const blocks = new Set<HTMLElement>();
  root.querySelectorAll<HTMLElement>("[data-char-scale]").forEach((span) => { const block = span.closest(SCALE_BLOCKS) as HTMLElement | null; if (block && root.contains(block)) blocks.add(block); });
  root.querySelectorAll<HTMLElement>("[data-whole-char-scale]").forEach((block) => blocks.add(block));
  for (const block of blocks) {
    const scale = wholeBlockScale(block);
    const spans = block.querySelectorAll<HTMLElement>("[data-char-scale]");
    if (scale) {
      const factor = scale / 100, left = block.style.marginLeft || "0px", right = block.style.marginRight || "0px";
      block.dataset.wholeCharScale = String(scale);
      const width = `calc((100% - ${left} - ${right}) / ${factor})`;
      if (block.style.width !== width) block.style.width = width;
      block.style.transform = `scaleX(${factor})`;
      block.style.transformOrigin = "left top";
      spans.forEach((span) => { span.style.display = "inline"; span.style.transform = "none"; });
    } else {
      if (block.dataset.wholeCharScale) { delete block.dataset.wholeCharScale; block.style.width = ""; block.style.transform = ""; block.style.transformOrigin = ""; }
      spans.forEach((span) => { const value = Number(span.dataset.charScale) || 100; span.style.display = "inline-block"; span.style.transform = `scaleX(${value / 100})`; span.style.transformOrigin = "left"; });
    }
  }
}
