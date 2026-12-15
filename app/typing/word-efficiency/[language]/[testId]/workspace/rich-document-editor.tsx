"use client";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { ConfirmDialog } from "@/components/efficiency/exam-chrome";
import { isHatchPattern, setBlockShadingPattern } from "@/lib/word-shading-patterns";
import { clearTextBorder, isTextBorder, setTextBorder, textBorderOf, textBorderValue } from "@/lib/word-text-border";
import { type TextEffects, applyTextEffects, clearTextEffects, hasTextEffects, readTextEffects, textEffectRunAttrs, textEffectsFromRun } from "@/lib/word-text-effects";
import { layoutCharScale, selectionFullyUnderlined, stripUnderline } from "@/lib/word-editor-dom";
import { generateRandomParagraphs, parseRandCommand } from "@/lib/word-random-text";
import { WordRuler, WordStatusBar, WordTitleBar, WordVerticalRuler, PX_PER_INCH, type RulerIndent, type RulerMetrics } from "@/components/word-efficiency/word-window-chrome";
import { useRouter } from "next/navigation";
import type { MatterParagraph, WorkingMatterSnapshot } from "@/lib/word-docx";
import { APPROVED_WORD_FONTS, isWordCommandEnabled, normalizeWordEditorCapabilities, WORD_EDITOR_RIBBON, type WordEditorTab } from "@/lib/word-editor-capabilities";
import { WordEditorRibbon } from "@/components/word-efficiency/word-editor-ribbon";
import { autosaveWordDocument, submitWordDocument } from "../../../actions";
import { insertOnlinePicture, sortSelectedBlocks } from "@/lib/word-editor-browser-tools";
import { applyCellFormat, readCellFormat, type CellFormat } from "@/lib/word-table-format";
import { setShading as setCellShading } from "@/lib/word-table-model";
import { DEFAULT_PEN, DEFAULT_STYLE_OPTIONS, TABLE_STYLE_OPTION_KEYS, applyBorders, autoFit, columnWidths, cycleTextDirection, deleteCellShift, deleteColumn, deleteRow, distributeColumns, distributeRows, evaluateFormula, insertColumn, insertRow, mergeCells, normalizeTable, paragraphsToTable, penValue, readTableAttrs, renderTableAttrs, rowHeights, selectionRect, setCellBorder, setCellMargins, setColumnWidth, setRowHeight, setShading, setStyleOption, setTableAlign, setTableStyle, setTextDirection, slotOf, sortTableBy, splitCell, splitTable, tableCellMargins, tableGrid, tableToParagraphs, insertCellShift, setTableWidth, tableWidth, setTableIndent, tableIndent, setTableWrap, setCellSpacing, cellSpacing, setRowHeightRule, setRowCanSplit, setCellOptions, cellOptions, setTableAltText, BORDER_WIDTHS, type BorderCommand, type BorderSide, type Pen, type TableStyleOptionKey } from "@/lib/word-table-model";
import { PageLayoutGroups, type PageLayoutAction, type PageLayoutState } from "@/components/word-efficiency/word-page-layout";
import { ViewGroups } from "@/components/word-efficiency/word-view-tab";
import { HF_ICONS, HeaderFooterToolsGroups, type HeaderFooterAction } from "@/components/word-efficiency/word-header-footer-tools";
import { InsertMenu } from "@/components/word-efficiency/word-insert-menus";
import { MARGIN_PRESETS, PAPER_SIZES, PAPER_WIDTH_PX, DEFAULT_PAGE_SETUP, paddingText, paperForPage, paperFromWidth, parsePadding, renderedPadding, type MarginsCm, type PageSetupValues } from "@/lib/word-page-setup";
import { TableDesignGroups, TableLayoutGroups, WordPalette, type TableToolsAction, type TableToolsState } from "@/components/word-efficiency/word-table-tools";
import { canonicalWordMeasurement } from "@/lib/word-editor-measurements";
import { adjustParagraphIndent, changeEditorRangeCase, clearEditorRangeFormatting, clearInnerRunStyles, clearInnerStrike, clearInnerUnderline, expandListBlocks, inheritedHighlight, inheritedTextDecoration, parseInches, reattachOrphanedListItems, selectedEditorBlocks, snapshotPaintStyle, wrapEditorRange, type EditorRunStyles } from "@/lib/word-editor-dom";
import { createEditorBlock, editorBlockAttrs, editorBlockType, expandListElements, regroupListElements } from "@/lib/word-editor-structure";
import { buildDocumentText, expandReplacement, findMatches, krutiDevKeysAsUnicode, formatOnlyMatches, matchSatisfiesFormat, rangeForMatch, type FindEngineOptions, type Segment, type TextMatch } from "@/lib/word-find-engine";
import { PageSetupDialog2013, InsertHyperlinkDialog2013, BookmarkDialog2013, BLANK_FONT_VALUES, type ReplaceFormat, BordersShadingDialog2013, CellOptionsDialog2013, InsertCellsDialog2013, bordersPreset, shadingResultColor, type BorderEdgeKey, type CellOptionsValues, type TableOptionsValues, ConvertTextToTableDialog2013, ConvertToTextDialog2013, DateTimeDialog2013, DeleteCellsDialog2013, DropCapDialog2013, HorizontalLineDialog2013, TabsDialog2013, WatermarkDialog2013, DEFAULT_WATERMARK, type WatermarkValues, FindReplaceDialog2013, FontDialog2013, FormulaDialog2013, InsertTableDialog2013, PageNumberFormatDialog2013, ParagraphDialog2013, SortDialog2013, SplitCellsDialog2013, SymbolDialog2013, TableOptionsDialog2013, TablePropertiesDialog2013, Word13Chrome, formatFormulaResult, type BordersShadingValues, type PageNumberFormatValues, type SortValues, type TablePropertiesValues } from "@/components/word-efficiency/word-2013-dialogs";
import { borderOnSheet, defaultBorderOptions, formatPageBorder, pageBorderRect, parsePageBorder, PT_PX, WHOLE_DOCUMENT } from "@/lib/word-page-border";
import { caretInPosition, emptyPositionAt, ensureHeaderFooterMarkers, headerFooterZone, keepPositionTypeable, mergeHeaderFooterPositions, repairHeaderFooterZones, restoreHeaderFooterTabs, typeInPosition } from "@/lib/word-header-footer-tabs";
import { nextWordFontSize } from "@/lib/word-font-sizes";
import { DEFAULT_TAB_STOP_CM, formatTabStops, layoutTabStops, makeTabSpan, parseTabStops, type TabStop } from "@/lib/word-tab-stops";
import { applyHorizontalLine, DEFAULT_HORIZONTAL_LINE, horizontalLineAttrs, parseHorizontalLineAttrs, readHorizontalLine, type HorizontalLineValues } from "@/lib/word-horizontal-line";
import { DATE_LANGUAGES, FOOTER_STYLES, HEADER_STYLES, PAGE_NUMBER_FORMATS as WORD_PAGE_NUMBER_FORMATS, PAGE_NUMBER_GALLERIES, QUICK_TABLES, SPECIAL_CHARACTERS, SYMBOL_SUBSETS, CUSTOM_HEADER_FOOTER_KEY, dateTimeFormatCodes, dateTimeFormats, formatPageNumber, loadCustomHeaderFooterStyles, pageNumberLabel, recentSymbols, rememberSymbol, symbolsInSubset } from "@/lib/word-insert-gallery";

type ViewState = { zoom:number; ruler:boolean; gridlines:boolean; documentMap:boolean; thumbnails:boolean; formattingMarks:boolean; statusBar:boolean; mode:"print"|"reading"|"web"|"outline"|"draft" };
const ATTEMPT_AUTOSAVE_INTERVAL_MS=20_000;
const DEFAULT_VIEW:ViewState={zoom:100,ruler:true,gridlines:false,documentMap:false,thumbnails:false,formattingMarks:false,statusBar:true,mode:"print"};
const TABLE_TOOL_ACTIONS:[string,string][]=[["add-row-above","Insert Above"],["add-row-below","Insert Below"],["add-column-left","Insert Left"],["add-column-right","Insert Right"],["remove-row","Delete Row"],["remove-column","Delete Column"],["remove-table","Delete Table"]];
const BORDER_SIDE_KEYWORDS=new Set(["all","outside","top","bottom","left","right"]);const BORDER_CSS="1px solid #0e7490";
// A paragraph border on some sides is saved as the sides, in this order: "bottom,left". One side is the same word as
// before ("bottom"); all four stay "all". Word adds each side to the border, so "left and bottom only" can be made.
const BORDER_SIDES=["top","right","bottom","left"]as const;
const borderSidesOf=(kind:string):string[]|null=>{if(kind==="all"||kind==="outside")return[...BORDER_SIDES];const parts=kind.split(",");return parts.length>0&&parts.every(part=>(BORDER_SIDES as readonly string[]).includes(part))?parts:null};
// A border on some sides in a chosen line (Borders and Shading, or the Borders button after it) keeps its line:
// "1px solid #00b050 sides:bottom,left" -- the plain side words above always mean the default line.
const CUSTOM_BORDER_SIDES=/^(.+) sides:((?:top|right|bottom|left)(?:,(?:top|right|bottom|left))*)$/;
const isBorderSideKind=(kind:string)=>BORDER_SIDE_KEYWORDS.has(kind)||(kind.includes(",")&&borderSidesOf(kind)!==null)||CUSTOM_BORDER_SIDES.test(kind);
const currentBorderSides=(block:HTMLElement)=>{const style=getComputedStyle(block);return BORDER_SIDES.filter(side=>{const name=side[0].toUpperCase()+side.slice(1)as"Top"|"Right"|"Bottom"|"Left";return style[`border${name}Style`]!=="none"&&Number.parseFloat(style[`border${name}Width`])>0})};
const setBlockBorderSides=(block:HTMLElement,sides:string[],line?:string|null)=>{const ordered=BORDER_SIDES.filter(side=>sides.includes(side));applyBorderStyle(block,"none");delete block.dataset.borderKind;if(ordered.length===0)return;if(line){if(ordered.length===4){block.style.border=line;return}const kind=`${line} sides:${ordered.join(",")}`;applyBorderStyle(block,kind);block.dataset.borderKind=kind;return}if(ordered.length===4){applyBorderStyle(block,"all");block.dataset.borderKind="all";return}applyBorderStyle(block,ordered.join(","));block.dataset.borderKind=ordered.join(",")};
// A paragraph border with Setting: Shadow is kept as "<line> effect:shadow" (13 Dec 2026; before, it was saved as a plain Box).
const PARAGRAPH_SHADOW=/ effect:shadow$/;
function applyBorderStyle(html:HTMLElement,kind:string){html.style.borderTop=html.style.borderRight=html.style.borderBottom=html.style.borderLeft=html.style.border="";html.style.boxShadow="";if(PARAGRAPH_SHADOW.test(kind)){kind=kind.replace(PARAGRAPH_SHADOW,"");html.style.boxShadow="4px 4px 0 #808080"}const custom=CUSTOM_BORDER_SIDES.exec(kind);if(custom){for(const side of custom[2].split(","))html.style.setProperty(`border-${side}`,custom[1]);return}if(kind==="all"||kind==="outside")html.style.border=BORDER_CSS;else if(kind==="top")html.style.borderTop=BORDER_CSS;else if(kind==="bottom")html.style.borderBottom=BORDER_CSS;else if(kind==="left")html.style.borderLeft=BORDER_CSS;else if(kind==="right")html.style.borderRight=BORDER_CSS;else if(kind.includes(",")&&borderSidesOf(kind))for(const side of borderSidesOf(kind)!)html.style.setProperty(`border-${side}`,BORDER_CSS);else html.style.border=kind}
type DialogState={kind:"symbol"}|{kind:"dateTime"}|{kind:"hyperlink";text:string}|{kind:"bookmark";names:string[]}|{kind:"tableProperties";values:TablePropertiesValues;tab?:"table"|"row"|"column"|"cell"|"alt";options:TableOptionsValues;cellOptions:CellOptionsValues;borders:BordersShadingValues}|{kind:"splitCells";canMerge:boolean}|{kind:"tableOptions";values:TableOptionsValues}|{kind:"insertCells"}|{kind:"pageSetup";tab:"margins"|"paper"|"layout";values:PageSetupValues;borders:BordersShadingValues}|{kind:"tableSort";columns:number;headerNames:string[];numericColumns:boolean[]}|{kind:"convertToText"}|{kind:"convertTextToTable";rows:number;texts:string[]}|{kind:"tableFormula";initial:string}|{kind:"deleteCells"}|{kind:"bordersShading";initial:BordersShadingValues;tab?:"borders"|"page"|"shading"}|({kind:"pageNumberFormat"}&PageNumberFormatValues)|{kind:"insertTable"}|{kind:"insertTableCustom"}|{kind:"tableEdit"}|{kind:"margins";top:string;right:string;bottom:string;left:string}|{kind:"watermark";values:WatermarkValues}|{kind:"pageColor";value:string}|{kind:"columns";value:string}|{kind:"pageSize";value:string}|{kind:"lineSpacingOptions";before:string;after:string;specialIndentMode:string;specialIndentAmount:string}|{kind:"paragraphBorders";initial:BordersShadingValues;tab?:"borders"|"page"|"shading"}|{kind:"findReplace";mode:"find"|"replace"|"goto";query:string;replacement:string;matchCase:boolean;wholeWord:boolean;wildcards:boolean;matchPrefix:boolean;matchSuffix:boolean;ignorePunctuation:boolean;ignoreWhitespace:boolean;formatHighlight:boolean;bookmarks:string[];hadSelection:boolean;selectionIsQuery?:boolean;highlightColor?:string}|{kind:"zoom";value:string}|{kind:"sort";value:string}|{kind:"pageNumber";position:string;alignment:string;style:string;format:string;startAt:string}|{kind:"headerFooterGallery";which:"header"|"footer";hasExisting:boolean;customStyles:{name:string;preview:string;html:string}[]}|{kind:"dropCapOptions";position:string;fontFamily:string;lines:string;distance:string}|{kind:"horizontalLine";values:HorizontalLineValues}|{kind:"tabs";stops:TabStop[];defaultStop:number}|{kind:"font";bold:boolean;italic:boolean;fontFamily:string;fontSize:string;color:string;underlineStyle:string;underlineColor:string;strike:boolean;doubleStrike:boolean;superscript:boolean;subscript:boolean;smallCaps:boolean;allCaps:boolean;hidden:boolean;outline:boolean;emboss:boolean;textEffects?:TextEffects;charScale:string;charSpacing:string;charPosition:string;kerningEnabled:boolean;kerningMin:string}|{kind:"paragraph";alignment:string;marginLeft:string;marginRight:string;specialIndentMode:string;specialIndentAmount:string;spaceBefore:string;spaceAfter:string;lineSpacing:string;hyphens:boolean;lineNumbers:boolean};
// Next.js rotates the id every Server Action is called by at each deploy
// (see node_modules/next/dist/docs/01-app/02-guides/server-actions.md,
// "Deployment considerations"), so a page a student already had open when
// a new version went live is still holding an old, now-unrecognized id --
// this is what "Server Action "<id>" was not found on the server" means.
// It isn't a data problem and nothing was lost; the fix is just a fresh
// page load, which is exactly the "surface the error as a retry path"
// guidance those docs give -- so this is detected and turned into an
// actionable refresh prompt instead of a cryptic hash and a doc link.
function isStaleServerActionError(error:unknown){return error instanceof Error&&/Server Action ".*" was not found on the server/.test(error.message)}
// preview is plain text for display only -- content is the real HTML that
// gets inserted. The gallery preview never renders raw HTML markup at
// all (custom-saved or built-in), so nothing saved into localStorage by
// "Save Selection to Gallery" can be re-executed just by opening the
// gallery again.
const HEADER_FOOTER_STYLES:{name:string;preview:string;content:string}[]=[
 {name:"Blank",preview:"[Type text]",content:"[Type text]"},
 {name:"Blank (Three Columns)",preview:"[Type text]   [Type text]   [Type text]",content:'<span style="display:inline-block;width:33%">[Type text]</span><span style="display:inline-block;width:33%;text-align:center">[Type text]</span><span style="display:inline-block;width:33%;text-align:right">[Type text]</span>'},
 {name:"Alphabet",preview:"[Type the document title] (underlined)",content:'<span style="display:block;border-bottom:2px solid #94a3b8;padding-bottom:4px;font-weight:700">[Type the document title]</span>'},
 {name:"Annual",preview:`[Type the document title] · ${new Date().getFullYear()}`,content:`<span style="display:block;border-bottom:1px solid #cbd5e1;padding-bottom:4px">[Type the document title] &middot; ${new Date().getFullYear()}</span>`},
];
const PAGE_NUMBER_STYLES:{id:string;label:string}[]=[{id:"plain",label:"Plain Number"},{id:"pageX",label:"Page X"},{id:"accentBar",label:"Accent Bar"}];
const PAGE_NUMBER_FORMATS:{id:string;label:string;render:(n:number)=>string}[]=[
 {id:"1",label:"1, 2, 3, …",render:n=>String(n)},
 {id:"a",label:"a, b, c, …",render:n=>toAlpha(n).toLowerCase()},
 {id:"A",label:"A, B, C, …",render:n=>toAlpha(n).toUpperCase()},
 {id:"i",label:"i, ii, iii, …",render:n=>toRoman(n).toLowerCase()},
 {id:"I",label:"I, II, III, …",render:n=>toRoman(n).toUpperCase()},
];
function toAlpha(n:number){let value="",remaining=Math.max(1,Math.round(n));while(remaining>0){remaining--;value=String.fromCharCode(65+(remaining%26))+value;remaining=Math.floor(remaining/26)}return value}
function toRoman(n:number){const table:[number,string][]=[[1000,"M"],[900,"CM"],[500,"D"],[400,"CD"],[100,"C"],[90,"XC"],[50,"L"],[40,"XL"],[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]];let remaining=Math.max(1,Math.round(n)),value="";for(const[amount,symbol]of table)while(remaining>=amount){value+=symbol;remaining-=amount}return value}
function pageNumberText(style:string,format:string,startAt:string){const number=PAGE_NUMBER_FORMATS.find(item=>item.id===format)?.render(Math.max(1,Number(startAt)||1))??String(Math.max(1,Number(startAt)||1));return style==="pageX"?`Page ${number}`:style==="accentBar"?`— ${number} —`:number}
// (top,right,bottom,left) in mm, matching applyMargins's parameter order --
// the same real Word preset values shown in the Margins gallery screenshot.
// Mirrored has no true facing-page model here, so inside/outside collapse
// to left/right (harmless since this tool has no multi-page spreads).
const MARGIN_PRESET_VALUES:Record<string,[string,string,string,string]>={normal:["25.4","25.4","25.4","25.4"],narrow:["12.7","12.7","12.7","12.7"],moderate:["25.4","19.1","25.4","19.1"],wide:["25.4","50.8","25.4","50.8"],mirrored:["25.4","25.4","25.4","31.8"],office2003:["25.4","31.8","25.4","31.8"]};
// Approximate page-width-only px equivalents (96dpi) of the real Word paper
// sizes -- this tool has no distinct page height (continuous scroll), so
// only width is genuinely applied.
const PAGE_SIZE_WIDTHS:Record<string,number>=PAPER_WIDTH_PX;
// A paper size is its width AND height. The Size gallery used to set only the width, and Page Setup
// gave every paper A4's 1 : 1.414 shape, so Legal (8.5" x 14") was indistinguishable from Letter
// (8.5" x 11") -- "set page size Legal" could not be seen on the page or marked.
const paperRatio=(id:string,landscape:boolean)=>{const paper=PAPER_SIZES.find(size=>size.id===id);if(!paper)return null;const [w,h]=landscape?[paper.height,paper.width]:[paper.width,paper.height];return `${Math.round(w*100)/100} / ${Math.round(h*100)/100}`};
const ratioParts=(ratio:string)=>{const match=/^\s*([\d.]+)\s*\/\s*([\d.]+)\s*$/.exec(ratio);return match?[Number(match[1]),Number(match[2])]:null};

// Optional authoring-mode props let this exact editor be reused for admin
// "Model Answer" authoring (see app/admin/word-efficiency-tests/model-answer)
// without touching the default student-attempt behavior at all: every new
// prop defaults to the original hardcoded action/label/confirm/lock, so a
// caller that omits them (every existing student workspace) behaves
// byte-for-byte as before.
function RichDocumentEditorImpl({attemptId,original,initialDocument,capabilities:rawCapabilities,locked,mode="attempt",autosaveAction,submitAction,submitLabel="Submit Final Document",submitConfirmMessage="Submit your final document? You cannot edit it afterward.",oneTimeSubmit=true,submitPortalId,autoSubmit=false,documentLanguage="English (U.S.)",snapshotRef,randomText,fullHeight=false,paragraphDefaults,onReady,onSaved,questionBar,hideSubmit=false,showUnavailableTools=false,afterSubmit}:{
 // Shown between the ribbon and the page (the exam's current question).
 questionBar?:ReactNode;hideSubmit?:boolean;afterSubmit?:()=>void;attemptId:string;original:WorkingMatterSnapshot;initialDocument?:unknown;capabilities:unknown;locked:boolean;mode?:"attempt"|"authoring";autosaveAction?:typeof autosaveWordDocument;submitAction?:typeof submitWordDocument;submitLabel?:string;submitConfirmMessage?:string|null;oneTimeSubmit?:boolean;submitPortalId?:string;autoSubmit?:boolean;documentLanguage?:string;snapshotRef?:{current:(()=>unknown)|null};randomText?:{language:()=>"English"|"Hindi"};fullHeight?:boolean;paragraphDefaults?:{spaceAfter:number;lineHeight:number};onReady?:(snapshot:ReturnType<typeof toSnapshot>)=>void;onSaved?:(snapshot:ReturnType<typeof toSnapshot>)=>void;showUnavailableTools?:boolean}){
 const router=useRouter();
 // Load the result page in the background while the test is open, so after Submit it opens at once.
 useEffect(()=>{if(oneTimeSubmit&&mode==="attempt")router.prefetch(`/typing/word-efficiency/results/${attemptId}`)},[oneTimeSubmit,mode,attemptId,router]);
 const capabilities=useMemo(()=>normalizeWordEditorCapabilities(rawCapabilities),[rawCapabilities]);
 const visibleTabs=WORD_EDITOR_RIBBON.filter(tab=>capabilities.tabs[tab.id].enabled);
 const editor=useRef<HTMLDivElement>(null),imageInput=useRef<HTMLInputElement>(null),autosaveTimer=useRef<ReturnType<typeof setTimeout>|null>(null),scrollRef=useRef<HTMLDivElement>(null),chromeRef=useRef<()=>void>(()=>{}),chromeScheduled=useRef(false),saveNowRef=useRef<()=>Promise<void>>(async()=>{}),dirtyRef=useRef(false),submittedRef=useRef(locked),lastAutosave=useRef<ReturnType<typeof toSnapshot>|null>(null),savedRange=useRef<Range|null>(null),paginationDirty=useRef(true),paginationKey=useRef(""),lastHighlight=useRef("#FFFF00"),history=useRef<{states:EditorState[];index:number;lastAt:number;lastTyping:boolean}>({states:[],index:0,lastAt:0,lastTyping:false}),historyTimer=useRef<ReturnType<typeof setTimeout>|null>(null),typingEdit=useRef(false),hfMode=useRef<"header"|"footer"|null>(null),paintStyle=useRef<EditorRunStyles|null>(null),viewport=useRef<HTMLElement>(null),dialogTableRef=useRef<{table:HTMLTableElement;rowIndex:number;cellIndex:number}|null>(null),runRef=useRef<(id:string)=>void>(()=>{}),marginClick=useRef<{count:number;time:number;y:number}>({count:0,time:0,y:-9999});
 // Captured once, the moment the Find and Replace dialog opens (while the
 // document selection is still live) -- distinct from savedRange, which
 // serves toolbar formatting actions and can be overwritten while the
 // dialog is open. Typing into the dialog's own "Find what"/"Replace with"
 // inputs moves focus (and getSelection()) away from the document, so
 // find/replace must remember the scope up front rather than re-reading
 // getSelection() when Find Next/Replace/Replace All are actually clicked.
 const findScopeRange=useRef<Range|null>(null);
 const[tab,setTab]=useState<WordEditorTab>(visibleTabs.find(item=>item.id==="Home")?.id??visibleTabs[0]?.id??"Home"),[status,setStatus]=useState("Ready"),[submitted,setSubmitted]=useState(locked),[finalSubmitting,setFinalSubmitting]=useState(false),[view,setView]=useState<ViewState>(DEFAULT_VIEW),[message,setMessage]=useState(""),[showOriginal,setShowOriginal]=useState(false),[query,setQuery]=useState(""),[thumbnails,setThumbnails]=useState<{id:string;targetId:string;nodes:HTMLElement[]}[]>([]),[dialog,setDialog]=useState<DialogState|null>(null),[currentFont,setCurrentFont]=useState<string|undefined>(undefined),[currentFontSize,setCurrentFontSize]=useState<number|undefined>(undefined),[insideTable,setInsideTable]=useState(false),[paintMode,setPaintMode]=useState<"off"|"once"|"sticky">("off"),[insideHeaderFooter,setInsideHeaderFooter]=useState<"header"|"footer"|null>(null),[showDocumentText,setShowDocumentText]=useState(true),[headerFooterToolsSelected,setHeaderFooterToolsSelected]=useState(false),[tableToolsTab,setTableToolsTab]=useState<string|null>(null),[tableMode,setTableMode]=useState<"off"|"draw"|"erase"|"paint"|"sample">("off"),[pageRev,setPageRev]=useState(0),[hfRev,setHfRev]=useState(0),[lastShading,setLastShading]=useState<string|null>(null),[lastBorder,setLastBorder]=useState<BorderCommand>("all"),[tablePen,setTablePen]=useState<Pen>(DEFAULT_PEN),[showGridlines,setShowGridlines]=useState(true),[tableRev,setTableRev]=useState(0),[staleDeploy,setStaleDeploy]=useState(false),[ribbonCollapsed,setRibbonCollapsed]=useState(false),[metrics,setMetrics]=useState<RulerMetrics&{marginTop:number;marginBottom:number;height:number;sheets:number;sheetHeight:number;step:number}>({pageWidth:794,marginLeft:56,marginRight:56,marginTop:56,marginBottom:56,height:1123,sheets:1,sheetHeight:1123,step:1145}),[indent,setIndent]=useState<RulerIndent>({left:0,first:0,right:0}),[stats,setStats]=useState({words:0,pages:1,page:1});
 // Real Word: entering a header/footer automatically switches the ribbon to
 // Header & Footer Tools > Design; leaving it (Close, or clicking into the
 // body) automatically switches back. Only fires on the true/false edge so
 // a manual switch to a regular tab while still inside the header/footer
 // (allowed, matching real Word) isn't immediately undone by every re-render.
 const wasInsideHeaderFooter=useRef(false);
 useEffect(()=>{
  const nowInside=Boolean(insideHeaderFooter);
  if(nowInside&&!wasInsideHeaderFooter.current)setHeaderFooterToolsSelected(true);
  if(!nowInside&&wasInsideHeaderFooter.current){setHeaderFooterToolsSelected(false);dropEmptyHeaderFooter()}
  wasInsideHeaderFooter.current=nowInside;
 },[insideHeaderFooter]);
 useEffect(()=>{try{const saved=localStorage.getItem(`word-editor-view:${attemptId}`);if(saved)setView({...DEFAULT_VIEW,...JSON.parse(saved)})}catch{}},[attemptId]);
 useEffect(()=>{try{localStorage.setItem(`word-editor-view:${attemptId}`,JSON.stringify(view))}catch{}},[attemptId,view]);
 useEffect(()=>()=>{if(autosaveTimer.current)clearTimeout(autosaveTimer.current)},[]);
 useEffect(()=>{submittedRef.current=submitted},[submitted]);
 // Dot-dash / Dot-dot-dash underlines are drawn by CSS (globals.css) in --word-underline-color; keep
 // it equal to the underline colour, however the underline was applied (ribbon, Font dialog, loaded).
 // Typing over a selected "[Type here]" replaces just that placeholder, in its own place, as in Word.
 // The browser's own typing merged a Blank (Three Columns) header/footer's right-hand box into the
 // middle one, leaving "[Type here]" behind as text (EFFICIENCY TEST 4 Q3b).
 useEffect(()=>{const root=editor.current;if(!root)return;const onBeforeInput=(event:InputEvent)=>{const deleting=event.inputType==="deleteContentForward"||event.inputType==="deleteContentBackward";if(!(deleting||(event.inputType==="insertText"&&event.data))||submittedRef.current)return;const range=getSelection()?.rangeCount?getSelection()!.getRangeAt(0):null;if(!range)return;const position=deleting?null:emptyPositionAt(range);if(position){event.preventDefault();const caret=typeInPosition(position,event.data??"");const selection=getSelection();selection?.removeAllRanges();selection?.addRange(caret);root.dispatchEvent(new Event("input",{bubbles:true}));return}const selected=range.startContainer===range.endContainer&&range.endOffset===range.startOffset+1?range.startContainer.childNodes[range.startOffset]:null;const holder=(selected instanceof Element&&selected.matches("[data-placeholder]")?selected:null)??(range.startContainer instanceof Element?range.startContainer:range.startContainer.parentElement)?.closest("[data-placeholder]");if(!holder||!root.contains(holder))return;event.preventDefault();
  // Delete/Backspace on a placeholder removes only the placeholder: its header/footer position stays
  // (as Word keeps the tab), so text in the right-hand position does not slide into the middle.
  const text=document.createTextNode(deleting?"":event.data??"");holder.replaceWith(text);const caret=document.createRange();caret.setStart(text,text.length);caret.collapse(true);const selection=getSelection();selection?.removeAllRanges();selection?.addRange(caret);root.dispatchEvent(new Event("input",{bubbles:true}))};root.addEventListener("beforeinput",onBeforeInput);return()=>root.removeEventListener("beforeinput",onBeforeInput)},[]);
 // Every header/footer line laid out in Word's three tab positions keeps its tab markers (the invisible box before the centre
 // and right positions that lets the cursor sit at the start of the right-hand text): put back when a design from the
 // gallery was inserted without them, or an edit removed one.
 useEffect(()=>{const root=editor.current;if(!root)return;const fix=()=>{const node=getSelection()?.anchorNode;const area=(node instanceof Element?node:node?.parentElement)?.closest("header,footer");if(area&&root.contains(area))ensureHeaderFooterMarkers(area)};document.addEventListener("selectionchange",fix);root.addEventListener("input",fix);return()=>{document.removeEventListener("selectionchange",fix);root.removeEventListener("input",fix)}},[]);
 // Copy / Cut keep what was selected, with its formatting, so Home > Paste puts it back as Word does --
 // Ctrl+C / Ctrl+X too, not only the ribbon buttons. Paste used to ask the browser for the clipboard's
 // plain text, which browsers refuse or prompt for, so nothing was pasted.
 const copied=useRef<{html:string;text:string}|null>(null);
 const rememberCopy=(range:Range)=>{const box=document.createElement("div");box.appendChild(range.cloneContents());for(const element of box.querySelectorAll("[id],[data-paragraph-number]")){element.removeAttribute("id");element.removeAttribute("data-paragraph-number")}copied.current={html:box.innerHTML,text:range.toString()};return copied.current};
 useEffect(()=>{const root=editor.current;if(!root)return;const onCopy=()=>{const selection=getSelection();if(selection?.rangeCount&&!selection.isCollapsed&&root.contains(selection.anchorNode))rememberCopy(selection.getRangeAt(0))};root.addEventListener("copy",onCopy);root.addEventListener("cut",onCopy);return()=>{root.removeEventListener("copy",onCopy);root.removeEventListener("cut",onCopy)}},[]);
 useEffect(()=>{const root=editor.current;if(!root)return;syncPatternUnderlines(root);const observer=new MutationObserver(()=>syncPatternUnderlines(root));observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:["style","data-underline-style","data-underline-color"]});return()=>observer.disconnect()},[]);
 // Lets a host (the admin document designer) read the editor's CURRENT document at any moment,
 // e.g. when its form is submitted, instead of waiting for the next autosave.
 // VIEW settings: a reopened answer shows the view it was saved with; a change of view (mode, ruler, gridlines,
 // navigation pane, zoom) is written on the page and saved with the answer, as any other change.
 const viewSynced=useRef(false);
 useEffect(()=>{const page=editor.current;if(page?.dataset.viewMode){const saved=readViewSettings(page);setView(current=>({...current,mode:saved.mode,ruler:saved.ruler,gridlines:saved.gridlines,documentMap:saved.navigationPane,zoom:saved.zoom}))}const timer=setTimeout(()=>{viewSynced.current=true},0);return()=>clearTimeout(timer)},[]);
 useEffect(()=>{const page=editor.current;if(!page||!viewSynced.current)return;const next={viewMode:view.mode,viewRuler:String(view.ruler),viewGridlines:String(view.gridlines),viewNavigation:String(view.documentMap),viewZoom:String(view.zoom)};if(Object.entries(next).every(([key,value])=>page.dataset[key]===value))return;Object.assign(page.dataset,next);if(!submittedRef.current)changed()},[view.mode,view.ruler,view.gridlines,view.documentMap,view.zoom]);// eslint-disable-line react-hooks/exhaustive-deps -- changed() reads the latest page itself
 // Character Scale is laid out per paragraph (see layoutCharScale); re-laid out after any change, once per frame.
 useEffect(()=>{const root=editor.current;if(!root)return;let queued=false;const schedule=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;if(editor.current)layoutCharScale(editor.current)})};schedule();const observer=new MutationObserver(schedule);observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["data-char-scale"]});return()=>observer.disconnect()},[]);
 useEffect(()=>{if(!snapshotRef)return;snapshotRef.current=()=>editor.current?toSnapshot(editor.current):null;return()=>{snapshotRef.current=null}},[snapshotRef]);
 useEffect(()=>{if(mode==="authoring")return;const flush=()=>{if(dirtyRef.current&&!submittedRef.current)void saveNowRef.current()};const onVisibility=()=>{if(document.visibilityState==="hidden")flush()};document.addEventListener("visibilitychange",onVisibility);window.addEventListener("pagehide",flush);return()=>{document.removeEventListener("visibilitychange",onVisibility);window.removeEventListener("pagehide",flush)}},[mode]);
 const[submitSlot,setSubmitSlot]=useState<HTMLElement|null>(null);
 useEffect(()=>{if(submitPortalId)setSubmitSlot(document.getElementById(submitPortalId))},[submitPortalId]);
 useEffect(()=>{const el=editor.current;if(!el)return;const observer=new ResizeObserver(()=>chromeRef.current());observer.observe(el);chromeRef.current();return()=>observer.disconnect()},[]);
 useEffect(()=>{chromeRef.current()},[view.zoom,view.mode,view.ruler]);
 // A practice document's table cell formatting (bold, underline, colour, alignment, shading) is put on its cells
 // before anything reads the page -- the pristine baseline below, or a restored autosave that replaces it.
 useLayoutEffect(()=>{for(const paragraph of original.paragraphs){if(paragraph.type!=="table"||!paragraph.cellFormats)continue;const table=editor.current?.querySelector<HTMLTableElement>(`table[id="${paragraph.id}"]`);if(!table)continue;[...table.rows].forEach((row,r)=>[...row.cells].forEach((cell,c)=>{const format=paragraph.cellFormats?.[r]?.[c];if(!format)return;const{shading,...text}=format;applyCellFormat(cell,{...text,...(paragraph.cellSizes?.[r]?.[c]?{fontSize:paragraph.cellSizes[r][c]!}:{}),...(paragraph.cellFonts?.[r]?.[c]?{fontFamily:paragraph.cellFonts[r][c]!}:{})}as CellFormat);if(shading)setCellShading(cell,shading)}))}},[]);// eslint-disable-line react-hooks/exhaustive-deps -- the starting document is drawn once
 useEffect(()=>{if(mode==="authoring"&&editor.current)onReady?.(toSnapshot(editor.current))},[]);// eslint-disable-line react-hooks/exhaustive-deps -- captures the pristine as-rendered baseline once, before initialDocument (if any) overwrites the DOM below
 useEffect(()=>{if(initialDocument&&typeof initialDocument==="object"&&Array.isArray((initialDocument as {blocks?:unknown}).blocks)){const snapshot=initialDocument as ReturnType<typeof toSnapshot>;renderStructuredSnapshot(editor.current,snapshot);lastAutosave.current=snapshot}const page=editor.current;if(page){ensureTrailingParagraph(page);history.current={states:[takeState(page)],index:0,lastAt:0,lastTyping:false}}},[initialDocument]);
 // Undo / Redo keep whole document states. The browser's own undo only knows its own
 // editing commands, not the many changes this editor makes itself (lists, borders, page
 // setup, header/footer...), and replaying it after those scrambled paragraphs -- one
 // Ctrl+Z after adding a bullet emptied the list and lost that paragraph's text.
 const recordHistory=()=>{historyTimer.current=null;const page=editor.current;if(!page)return;const state=takeState(page,savedRange.current);const log=history.current;const current=log.states[log.index];if(current&&current.html===state.html&&current.attrs===state.attrs)return;const typing=typingEdit.current;typingEdit.current=false;const now=Date.now();
  if(typing&&log.lastTyping&&now-log.lastAt<1200&&log.index>0){log.states[log.index]=state}else{log.states=log.states.slice(0,log.index+1);log.states.push(state);if(log.states.length>200)log.states.shift();log.index=log.states.length-1}log.lastAt=now;log.lastTyping=typing};
 const stepHistory=(direction:-1|1)=>{const page=editor.current;if(!page||submitted)return;if(historyTimer.current){clearTimeout(historyTimer.current);recordHistory()}const log=history.current;const target=log.index+direction;if(target<0||target>=log.states.length)return;const caret=(direction<0?log.states[log.index]:log.states[target]).caret;log.index=target;log.lastTyping=false;restoreState(page,log.states[target],caret);{const restored=getSelection();savedRange.current=restored?.rangeCount&&page.contains(restored.anchorNode)?restored.getRangeAt(0).cloneRange():null}hfMode.current=null;setInsideHeaderFooter(null);setPageRev(rev=>rev+1);changed()};
 // selectionchange fires many times for a single user action -- a ribbon
 // click that runs document.execCommand, a click on text, arrow-key
 // navigation can each produce several events in a row. getComputedStyle
 // below forces the browser to flush layout synchronously, so running the
 // full measurement on every one of those events (instead of once) is
 // exactly the kind of per-click layout thrashing that made ribbon clicks
 // feel slow to react, worse the longer the working document gets.
 // Coalescing to at most one measurement per animation frame keeps a
 // single click down to a single forced layout.
 useEffect(()=>{let scheduled=false;const measure=()=>{scheduled=false;const selection=getSelection();if(selection?.rangeCount&&editor.current?.contains(selection.anchorNode)){if(clampSelectionToArea(selection))return;savedRange.current=selection.getRangeAt(0).cloneRange();const node=selection.anchorNode,parent=node instanceof Element?node:node?.parentElement;if(parent){
     // The Font box shows the font of the first selected text. A selection that starts at the paragraph
     // itself (not inside its text) read the paragraph's default font (Segoe UI), not the text's.
     let probe:Node|null=node instanceof Element?node.childNodes[Math.min(selection.anchorOffset,Math.max(0,node.childNodes.length-1))]??node:node;if(probe&&probe.nodeType!==Node.TEXT_NODE){const walker=document.createTreeWalker(probe,NodeFilter.SHOW_TEXT,{acceptNode:text=>(text.textContent??"").trim()?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP});probe=walker.nextNode()??probe}
     const fontSource=(probe instanceof Element?probe:probe?.parentElement)??parent;
     // Text with no font of its own is in the document's default font, which Word calls "Calibri (Body)";
     // the page's inherited CSS font (Segoe UI) is not a font the student chose.
     let styledFont=false;for(let at:Element|null=fontSource;at&&at!==editor.current;at=at.parentElement)if((at as HTMLElement).style?.fontFamily){styledFont=true;break}
     const family=styledFont?approvedFont(getComputedStyle(fontSource).fontFamily):"Calibri (Body)";if(family)setCurrentFont(family);{const px=Number.parseFloat(getComputedStyle(fontSource).fontSize);if(Number.isFinite(px)&&px>0)setCurrentFontSize(Math.round(px*0.75*2)/2)}setInsideTable(Boolean(parent.closest("table")));{const nextCell=parent.closest("td,th")as HTMLTableCellElement|null;const focus=selection.focusNode,focusCell=(focus instanceof Element?focus:focus?.parentElement)?.closest("td,th")as HTMLTableCellElement|null??null;if(nextCell!==activeCellRef.current||focusCell!==focusCellRef.current){activeCellRef.current=nextCell;focusCellRef.current=focusCell;setTableRev(value=>value+1)}}{let block:Element|null=parent;while(block&&block.parentElement!==editor.current)block=block.parentElement;if(block){const style=getComputedStyle(block),number=(value:string)=>Number.parseFloat(value)||0;const next={left:number(style.marginLeft),first:number(style.textIndent),right:number(style.marginRight)};setIndent(prev=>prev.left===next.left&&prev.first===next.first&&prev.right===next.right?prev:next)}}const headerFooter=parent.closest("header,footer");setInsideHeaderFooter(headerFooter?headerFooter.tagName.toLowerCase()as"header"|"footer":null)}}};const remember=()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(measure)};document.addEventListener("selectionchange",remember);const cancel=(event:globalThis.KeyboardEvent)=>{if(event.key==="Escape"&&paintStyle.current){paintStyle.current=null;setPaintMode("off");setMessage("Format Painter cancelled.");return}if(!editor.current?.contains(document.activeElement)&&document.activeElement!==editor.current)return;const key=event.key.toLowerCase();if((event.ctrlKey||event.metaKey)&&!event.shiftKey&&!event.altKey&&key==="u"){event.preventDefault();runRef.current("underline");return}/* Ctrl+B / Ctrl+I through the ribbon's own Bold / Italic, so a selected field (page number) is formatted too */if((event.ctrlKey||event.metaKey)&&!event.shiftKey&&!event.altKey&&(key==="b"||key==="i")){event.preventDefault();runRef.current(key==="b"?"bold":"italic");return}if((event.ctrlKey||event.metaKey)&&!event.shiftKey&&!event.altKey&&key==="a"&&!(document.activeElement as Element|null)?.closest?.("td,th")&&editor.current){const page=editor.current;const blocks=[...page.children].filter(child=>child.tagName!=="HEADER"&&child.tagName!=="FOOTER");const area=hfMode.current?page.querySelector(`:scope > ${hfMode.current}`):null;const first=area??blocks[0],last=area??blocks.at(-1);if(first&&last){event.preventDefault();getSelection()?.setBaseAndExtent(first,0,last,last.childNodes.length);return}}const alignKey=({e:"alignCenter",l:"alignLeft",r:"alignRight",j:"justify"}as Record<string,string>)[key];if((event.ctrlKey||event.metaKey)&&!event.shiftKey&&!event.altKey&&alignKey){event.preventDefault();runRef.current(alignKey);return}if((event.ctrlKey||event.metaKey)&&!event.shiftKey&&key==="z"){event.preventDefault();runRef.current("undo");return}if((event.ctrlKey||event.metaKey)&&(key==="y"||(event.shiftKey&&key==="z"))){event.preventDefault();runRef.current("redo")}};document.addEventListener("keydown",cancel);return()=>{document.removeEventListener("selectionchange",remember);document.removeEventListener("keydown",cancel)}},[]);
 useEffect(()=>{const exactSize=(event:Event)=>{const size=(event as CustomEvent<number>).detail;if(Number.isFinite(size)&&size>=capabilities.fontSizeMin&&size<=capabilities.fontSizeMax)withCellsRef.current(()=>applyRunStyles({fontSize:`${size}pt`}))};window.addEventListener("word-editor-font-size",exactSize);return()=>window.removeEventListener("word-editor-font-size",exactSize)},[capabilities.fontSizeMin,capabilities.fontSizeMax]);
 useEffect(()=>{if(view.thumbnails)buildThumbnails()},[view.thumbnails,status]);
 const allowed=(id:string)=>{const capabilityId=({zoom:"zoom100",thumbnails:"documentMap",pageWidth:"twoPages",formatPainterSticky:"formatPainter"}as Record<string,string>)[id]??id,viewOnly=new Set(["selectAll","formattingMarks","printLayout","fullScreenReading","webLayout","outlineView","draftView","ruler","gridlines","documentMap","thumbnails","zoom","zoom100","onePage","twoPages","pageWidth","undo","redo"]);const clearDependencies=["fontName","fontSize","bold","italic","underline","strikeThrough","subscript","superscript","textEffects","highlightColor","fontColor"],clearFormatting=id==="clearCharacterFormatting",ok=clearFormatting?clearDependencies.every(command=>isWordCommandEnabled(capabilities,command)):isWordCommandEnabled(capabilities,capabilityId);if(ok&&editor.current){if(!clearFormatting&&!viewOnly.has(id)){const used=new Set((editor.current.dataset.operations??"").split(",").filter(Boolean));used.add(capabilityId);editor.current.dataset.operations=[...used].slice(0,256).join(",")}if(id==="selectAll"){const range=document.createRange(),selection=getSelection();range.selectNodeContents(editor.current);selection?.removeAllRanges();selection?.addRange(range);savedRange.current=range;return false}if(id==="formatPainter"||id==="formatPainterSticky"){activateFormatPainter(id==="formatPainterSticky");return false}if(id==="increaseFontSize"){applyFontStep(1);return false}if(id==="decreaseFontSize"){applyFontStep(-1);return false}if(id==="textEffects")return false;if(id==="clearCharacterFormatting"||id==="clearSelectionFormatting"){restoreSelection();const selection=getSelection();if(selection?.rangeCount){const range=clearEditorRangeFormatting(selection.getRangeAt(0));if(range){savedRange.current=range;changed()}}return false}if(id==="changeCase"){restoreSelection();const selection=getSelection();if(selection?.rangeCount){const source=selection.getRangeAt(0).toString(),mode=source===source.toLocaleUpperCase()?"lower":source===source.toLocaleLowerCase()?"title":"upper",range=changeEditorRangeCase(selection.getRangeAt(0),mode);if(range){savedRange.current=range;changed()}}return false}if(id==="increaseIndent"||id==="decreaseIndent"){if(changeListLevel(id==="increaseIndent"?1:-1))return false;if(adjustParagraphIndent(selectedBlocks(),id==="increaseIndent"?1:-1))changed();return false}if(["alignLeft","alignCenter","alignRight","justify"].includes(id)){const alignment=({alignLeft:"left",alignCenter:"center",alignRight:"right",justify:"justify"}as Record<string,string>)[id];
  // Table cells selected (or the cursor / a selection inside a table): those cells are aligned, as in Word. This used to
  // put text-align on the whole TABLE block, so "justify rows 1 and 3" justified every row (Hindi Word Test 21 Q15).
  const cells=alignTargetCells();if(cells.length){for(const cell of cells){cell.style.textAlign=alignment;for(const inner of cell.querySelectorAll<HTMLElement>("[style]"))inner.style.textAlign=""}changed();return false}
  const blocks=selectedBlocks();for(const block of blocks)block.style.textAlign=alignment;if(blocks.length)changed();return false}if(id==="shading"){const value=approvedCssColor(promptValue("Paragraph shading color:","#ffff00"));if(value){for(const block of selectedBlocks()){block.style.backgroundColor=value;setBlockShadingPattern(block,null)}changed()}return false}if(id==="multilevelList"){exec("insertOrderedList");const list=getSelection()?.anchorNode?.parentElement?.closest("ol");if(list)list.style.listStyleType="upper-roman";changed();return false}if(id==="sort"){// As in Word 2013: HOME > Sort inside a table opens the table Sort dialog (Sort by column, Text/Number, Header row), not the paragraph one.
if(insideTable){onTableTool("sortDialog");return false}setDialog({kind:"sort",value:"Ascending"});return false}if(id==="onlinePictures"){void insertOnlinePicture(editor.current,changed,setMessage);return false}}return ok};
 const saveNow=async()=>{if(autosaveTimer.current){clearTimeout(autosaveTimer.current);autosaveTimer.current=null}if(!editor.current||submittedRef.current)return;dirtyRef.current=false;const snapshot=toSnapshot(editor.current);setStatus("Saving…");try{const result=await(autosaveAction??autosaveWordDocument)(attemptId,snapshot);if(!result.ok){setStatus(result.error);return}lastAutosave.current=snapshot;setStatus("Saved")}catch(error){if(isStaleServerActionError(error)){setStaleDeploy(true);setStatus("A newer version of this page was published. Refresh to continue -- your last saved autosave is safe.");return}setStatus(process.env.NODE_ENV==="development"&&error instanceof Error?`Autosave failed: ${error.message}`:"Autosave failed")}};
 saveNowRef.current=saveNow;
 // Student attempts are NOT saved after every edit: each save re-reads the DOM and
 // sets React state, and keeping that out of the typing path leaves the browser's
 // native undo/redo stack alone. A save is scheduled once per quiet window (it is
 // not pushed back by further edits), plus on tab hide / page unload. The Model
 // Answer editor (authoring) keeps its quick debounce.
 // Admin document designer: every ordinary paragraph gets Word's default spacing (space after, line height) unless
 // the author set one, so typed, pasted and generated paragraphs are separated like in Word -- in the editor AND in
 // the saved working document.
 const applyParagraphDefaults=()=>{if(!paragraphDefaults||!editor.current)return;for(const child of Array.from(editor.current.children)){if(child.tagName!=="P")continue;const element=child as HTMLElement;if(!element.style.marginBottom)element.style.marginBottom=`${paragraphDefaults.spaceAfter}pt`;if(!element.style.lineHeight)element.style.lineHeight=String(paragraphDefaults.lineHeight)}};
 const changed=()=>{if(submitted)return;paginationDirty.current=true;if(editor.current)ensureTrailingParagraph(editor.current);applyParagraphDefaults();if(!historyTimer.current)historyTimer.current=setTimeout(recordHistory,0);if(!chromeScheduled.current){chromeScheduled.current=true;requestAnimationFrame(()=>{chromeScheduled.current=false;chromeRef.current()})}if(mode==="authoring"){setStatus("Unsaved changes");if(autosaveTimer.current)clearTimeout(autosaveTimer.current);autosaveTimer.current=setTimeout(()=>{void saveNowRef.current()},800);return}dirtyRef.current=true;if(!autosaveTimer.current)autosaveTimer.current=setTimeout(()=>{autosaveTimer.current=null;void saveNowRef.current()},ATTEMPT_AUTOSAVE_INTERVAL_MS)};
 // Word-window chrome: ruler margins, page/word counts and the current page are read from
 // the live editor DOM, never invented.
 const syncChrome=()=>{const el=editor.current;if(!el)return;
  // The sheet is drawn at its paper's width, as in Word: the chosen size (saved as maxWidth), else A4
  // (21 cm = 794 px). The page used to be a fixed 794 px wide whatever the size, so Executive landscape,
  // A3 or Letter had A4's width and the text wrapped differently from Word. Display only: the saved
  // pageLayout keeps maxWidth null for a document whose size was never chosen.
  const paperWidth=el.style.maxWidth||`${PAPER_WIDTH_PX.a4}px`;if(el.style.width!==paperWidth)el.style.width=paperWidth;const cs=getComputedStyle(el),px=(value:string)=>Number.parseFloat(value)||0;const pageWidth=el.offsetWidth,height=el.offsetHeight,zoomScale=view.zoom/100;
  const sheets=Math.max(1,Number(el.dataset.pageCount)||1),sheetHeight=px(el.style.getPropertyValue("--word-page-height"))||height,step=px(el.style.getPropertyValue("--word-page-step"))||height;
  const next={pageWidth,marginLeft:px(cs.paddingLeft),marginRight:px(cs.paddingRight),marginTop:px(cs.paddingTop),marginBottom:px(cs.paddingBottom),height,sheets,sheetHeight,step};
  setMetrics(prev=>prev.pageWidth===next.pageWidth&&prev.marginLeft===next.marginLeft&&prev.marginRight===next.marginRight&&prev.marginTop===next.marginTop&&prev.marginBottom===next.marginBottom&&prev.height===next.height&&prev.sheets===next.sheets&&prev.sheetHeight===next.sheetHeight&&prev.step===next.step?prev:next);
  // Pages, as in Word: the sheet's height comes from the paper (its width x the Page Setup
  // ratio), and the page grows a whole sheet at a time as the text fills it, with a page-break
  // line between sheets. A fixed A5/A4 shape used to leave the rest of the document (the
  // table) hanging below the page on the grey background, counted as "PAGE 1 OF 1".
  const ratioMatch=/^\s*([\d.]+)\s*\/\s*([\d.]+)\s*$/.exec(el.style.aspectRatio);
  const text=(el.innerText||"").trim(),words=text?text.split(/\s+/).length:0,pageHeight=pageWidth*(ratioMatch?Number(ratioMatch[2])/Number(ratioMatch[1]):Math.abs(pageWidth-816)<6?11/8.5:297/210);
  // The pages are laid out again whenever what decides the breaks changes: the paper's width or height (page size,
  // orientation), the margins, or the zoom. At a small zoom Chrome keeps every border and line at least one screen
  // pixel, so table rows and lines come out a little taller than at 100%; breaks kept from another zoom then left a
  // row hanging below the bottom margin (25%) or over the gap between sheets.
  const layoutKey=`${pageWidth}|${Math.round(pageHeight*10)}|${zoomScale}|${cs.paddingTop}|${cs.paddingRight}|${cs.paddingBottom}|${cs.paddingLeft}`;
  if(pageHeight>0&&(paginationDirty.current||paginationKey.current!==layoutKey)){paginationDirty.current=false;paginationKey.current=layoutKey;layoutTabStops(el,zoomScale||1);paginatePages(el,pageHeight,zoomScale||1);drawWordsOnlyUnderlines(el)}
  const pages=Math.max(el.querySelectorAll(":scope > hr").length+1,Number(el.dataset.pageCount)||1),pageStep=pageHeight+PAGE_GAP_PX;
  const area=scrollRef.current;let page=1;if(area&&pages>1){const offset=area.getBoundingClientRect().top+area.clientHeight/3-el.getBoundingClientRect().top;page=Math.min(pages,Math.max(1,Math.floor(offset/(pageStep*zoomScale))+1))}
  setStats(prev=>prev.words===words&&prev.pages===pages&&prev.page===page?prev:{words,pages,page})};
 chromeRef.current=syncChrome;
 // A font that arrives after the first layout (Kruti Dev 010) changes every paragraph's height, so the
 // pages are split again then; the split used to stay where the fallback font had put it, and a table
 // was left across the gap between two sheets.
 useEffect(()=>{const fonts=typeof document!=="undefined"?document.fonts:undefined;if(!fonts)return;let alive=true;const redo=()=>{if(!alive)return;paginationDirty.current=true;chromeRef.current?.()};void fonts.ready.then(redo);fonts.addEventListener("loadingdone",redo);return()=>{alive=false;fonts.removeEventListener("loadingdone",redo)}},[]);
 const applyRulerIndent=(next:RulerIndent,commit:boolean)=>{const blocks=selectedBlocks();if(!blocks.length)return;for(const block of blocks){block.style.marginLeft=`${next.left/PX_PER_INCH}in`;block.style.marginRight=`${next.right/PX_PER_INCH}in`;if(Math.abs(next.first)<0.5){delete block.dataset.specialIndentMode;delete block.dataset.specialIndentAmount;block.style.textIndent=""}else{const amount=`${Math.abs(next.first)/PX_PER_INCH}in`;block.dataset.specialIndentMode=next.first>0?"firstLine":"hanging";block.dataset.specialIndentAmount=amount;block.style.textIndent=next.first>0?amount:`-${amount}`}}setIndent(next);if(commit)changed()};
 // The live selection, when it is in the document; else the one remembered when focus left it.
 // Reading it never moves the selection: the exam page re-renders every second (the timer),
 // and re-selecting on render pulled focus out of the dialog box being typed in (keystrokes
 // then went into the document and replaced the selected paragraphs) and threw the header
 // cursor back to its previous place ("SA" was typed as "AS").
 const editorRange=()=>{const selection=getSelection();if(selection?.rangeCount&&editor.current?.contains(selection.anchorNode))return selection.getRangeAt(0);return savedRange.current?.startContainer.isConnected?savedRange.current:null};
 const restoreSelection=()=>{const selection=getSelection();if(selection?.rangeCount&&editor.current?.contains(selection.anchorNode))return;if(savedRange.current){selection?.removeAllRanges();selection?.addRange(savedRange.current)}};
 // Focus the page for a command without losing the selection. When focus is in a ribbon box (Font,
 // Font Size), focusing the page lets the browser drop its own collapsed cursor in, which replaced
 // the remembered selection, so the command applied to nothing ("the selection disappears").
 const focusKeepingSelection=()=>{const page=editor.current;if(!page)return;const kept=savedRange.current&&!page.contains(document.activeElement)&&document.activeElement!==page&&page.contains(savedRange.current.startContainer)?savedRange.current.cloneRange():null;page.focus();if(kept){const selection=getSelection();selection?.removeAllRanges();selection?.addRange(kept);savedRange.current=kept.cloneRange()}else restoreSelection()};
 const buildThumbnails=()=>{if(!editor.current)return;const children=[...editor.current.children]as HTMLElement[];const groups:HTMLElement[][]=[[]];for(const child of children){if(child.tagName==="HR")groups.push([]);groups[groups.length-1].push(child)}setThumbnails(groups.filter(group=>group.length).map((group,index)=>({id:`thumb-${index}`,targetId:group[0].id,nodes:group.map(element=>element.cloneNode(true)as HTMLElement)})))};
 const measuredFit=(mode:"width"|"height"|"twoPage")=>{const container=scrollRef.current??viewport.current,pageWidthPx=794;if(!container)return 100;if(mode==="width")return bounded(String(Math.round((container.clientWidth-32)/pageWidthPx*100)),10,500);if(mode==="twoPage")return bounded(String(Math.round((container.clientWidth-48)/(pageWidthPx*2)*100)),10,500);const pageHeightPx=editor.current?.scrollHeight||1123;return bounded(String(Math.round((container.clientHeight-32)/pageHeightPx*100)),10,500)};
 // document.execCommand's DOM-mutation algorithm has a long-standing
 // Chromium quirk: applying an inline style command (bold/italic/
 // underline/etc.) to a selection that spans a WHOLE block element --
 // exactly what selectByMargin's margin-click paragraph selection
 // produces -- can split that block into two, leaving one of the two
 // genuinely empty. Caught live TWICE now, two different ways: first, a
 // brand-new empty <p> inserted as an extra sibling (fixed by comparing
 // element references against a before-snapshot); then, reported again
 // on Underline specifically -- this time execCommand reused the
 // ORIGINAL <p>'s own element (same id, same reference) as the empty
 // half and put all the real text in a newly created clone right after
 // it, which a same-reference check waves through as "that one was
 // already here, not new" even though its content just vanished. Either
 // direction shifts every later paragraph's array position by one in
 // THIS document only -- fatal for position-based grading (see
 // word-document-diff.ts's diffBlock), which addresses paragraphs by
 // index and assumes the student's and the model answer's block arrays
 // line up one-to-one. Rather than trying to track which specific
 // element execCommand decided to keep -- an implementation detail this
 // has already been wrong about once -- key off the one signal that's
 // reliable either way: the number of top-level blocks. If it grew, a
 // split happened, and any block that's now completely empty (text,
 // image, table, rule) is the side effect, whichever element it
 // happens to be, existing reference or brand new; remove exactly as
 // many as the count grew by, so a document that legitimately already
 // had an empty paragraph elsewhere is left alone. undo/redo are
 // exempted since swapping in/out many blocks -- including ones that
 // are legitimately, intentionally empty -- is their whole job.
 const pruneStrayEmptyBlocks=(beforeCount:number)=>{
  if(!editor.current)return;
  let excess=editor.current.children.length-beforeCount;
  if(excess<=0)return;
  const isPrunable=(child:Element)=>{
   if(child.tagName==="HR"||child.tagName==="TABLE"||child.tagName==="FIGURE")return false;
   if(child.querySelector("img,table,hr"))return false;
   return(child.textContent??"").replace(/​/g,"").trim()===""
  };
  for(const child of[...editor.current.children]){
   if(excess<=0)break;
   if(!isPrunable(child))continue;
   child.remove();
   excess--;
  }
 };
 // Real reported bug: selecting a whole bullet/numbered line the normal
 // way (triple-click) and clicking Underline -- the same whole-block-
 // selection case pruneStrayEmptyBlocks exists for -- has a second,
 // worse Chromium execCommand failure mode, confirmed live: it unwraps
 // the ENTIRE <ul>/<ol>, turning every sibling <li> into a direct child
 // of the editor root instead of staying nested, and replaces the
 // actually-selected <li> with a bare formatting <span> that has no
 // list-item-ness at all ("jkl(*"-style silent corruption, but for list
 // structure instead of text). pruneStrayEmptyBlocks can't catch this --
 // none of the newly-orphaned top-level children are empty, they're the
 // list's own real content, so its emptiness check waves them through.
 // Left alone, the list silently stops being one block in the saved
 // document; it becomes several, which is exactly the position-based-
 // grading hazard pruneStrayEmptyBlocks's own comment above describes.
 // reattachOrphanedListItems (lib/word-editor-dom.ts) repairs it.
 const blockKey=(block:Element)=>(block.textContent??"").replace(/\s+/g," ").trim().slice(0,120);
 const wrapLooseText=(page:HTMLElement)=>{const selection=getSelection();const saved=selection?.rangeCount?[selection.anchorNode,selection.anchorOffset,selection.focusNode,selection.focusOffset]as const:null;let paragraph:HTMLParagraphElement|null=null;let wrapped=false;
  for(const node of[...page.childNodes]){const block=node.nodeType===1&&/^(P|UL|OL|TABLE|HEADER|FOOTER|FIGURE|HR|H[1-6]|DIV|BLOCKQUOTE|PRE|SECTION)$/.test((node as Element).tagName);if(block){paragraph=null;continue}if(node.nodeType===3&&!(node.textContent??"").trim()&&!paragraph)continue;if(!paragraph){paragraph=document.createElement("p");page.insertBefore(paragraph,node);wrapped=true}paragraph.append(node)}
  if(wrapped&&saved&&saved[0]?.isConnected&&saved[2]?.isConnected)try{selection?.setBaseAndExtent(saved[0],saved[1],saved[2],saved[3])}catch{}};
 // Typing in a ribbon box (Font, Font Size) moves focus out of the page; focusing the page again
 // lets the browser drop its own collapsed cursor in, which replaced the remembered selection, so
 // the font was applied to nothing ("the selection disappears"). Put the remembered selection back.
 // A field (page number, date, symbol...) is a locked piece (contenteditable=false) that the browser's formatting
 // commands skip, so "select the page number, Bold" did nothing (Hindi Word Test 5 Q7, 22 Nov 2026). As in Word,
 // the selected fields take the format too: it is set on the field itself (the saved run reads its shown style).
 // A formatting command can wrap a whole header/footer position or leave an empty copy of it behind; the line is put
 // back into its three positions (see repairHeaderFooterZones).
 const repairHeaderFooterLines=()=>{if(!editor.current)return;let fixed=false;for(const area of editor.current.querySelectorAll<HTMLElement>(":scope > header, :scope > footer"))if(repairHeaderFooterZones(area))fixed=true;if(fixed)changed()};
 const formatSelectedFields=(name:string,value?:string)=>{
  const selection=getSelection();if(!selection?.rangeCount||!editor.current)return;
  const range=selection.getRangeAt(0);
  const fields=[...editor.current.querySelectorAll<HTMLElement>("[data-field][contenteditable='false']")].filter(field=>range.intersectsNode(field));
  if(!fields.length)return;
  const shown=(field:HTMLElement)=>getComputedStyle(field);
  if(name==="bold"){const on=!fields.every(field=>Number(shown(field).fontWeight)>=600);for(const field of fields)field.style.fontWeight=on?"700":"400"}
  else if(name==="italic"){const on=!fields.every(field=>shown(field).fontStyle==="italic");for(const field of fields)field.style.fontStyle=on?"italic":"normal"}
  else if(name==="strikeThrough"){const on=!fields.every(field=>shown(field).textDecorationLine.includes("line-through"));for(const field of fields)field.style.textDecorationLine=on?"line-through":"none"}
  else if(name==="foreColor"&&value){for(const field of fields)field.style.color=value}
  else if(name==="fontName"&&value){for(const field of fields)field.style.fontFamily=value}
  else if((name==="hiliteColor"||name==="backColor")&&value){for(const field of fields)field.style.backgroundColor=value==="transparent"?"":value}
  else return;
  changed();
 };
 const exec=(name:string,value?:string)=>{focusKeepingSelection();// The font name is quoted for the browser: "Kruti Dev 010" unquoted is not valid CSS (a word starting
 // with a digit), so choosing it on the ribbon silently did nothing -- a student could not type a Hindi
 // header or footer in Kruti Dev 010.
 const safeValue=name==="fontName"&&value?cssFontFamily(value.replace(/ \((?:Headings|Body)\)$/u,"")):value;const beforeCount=name==="undo"||name==="redo"||!editor.current?null:editor.current.children.length;
  // Word keeps a paragraph's spacing, right indent, alignment, shading and border when it
  // gets bullets or numbering (or loses them); the browser's list command makes fresh
  // <li>s without them, and turning a bullet off leaves bare text, not a paragraph.
  const listCommand=name==="insertUnorderedList"||name==="insertOrderedList";
  const carried=listCommand?selectedBlocks().filter(block=>block.tagName==="P"||block.tagName==="LI").map(block=>({text:blockKey(block),toList:block.tagName==="P",style:{marginTop:block.style.marginTop,marginBottom:block.style.marginBottom,marginRight:block.style.marginRight,textAlign:block.style.textAlign,backgroundColor:block.style.backgroundColor,border:block.style.border,lineHeight:block.style.lineHeight},borderKind:block.dataset.borderKind})):[];
  const cellListsBefore=listCommand&&editor.current?new Set(editor.current.querySelectorAll<HTMLElement>("td ul,td ol,th ul,th ol")):null;
  document.execCommand(name,false,safeValue);formatSelectedFields(name,safeValue);repairHeaderFooterLines();if(beforeCount!==null){pruneStrayEmptyBlocks(beforeCount);if(editor.current)reattachOrphanedListItems(editor.current)}
  if(cellListsBefore&&editor.current)keepTablesOutOfLists(editor.current,cellListsBefore);
  if(listCommand&&editor.current)wrapLooseText(editor.current);
  if(cellListsBefore&&editor.current)keepTablesOutOfLists(editor.current,cellListsBefore);
  if(carried.length&&editor.current){const items=[...editor.current.querySelectorAll<HTMLElement>("li")],paragraphs=[...editor.current.querySelectorAll<HTMLElement>(":scope > p")];for(const paragraph of carried){const item=(paragraph.toList?items:paragraphs).find(target=>blockKey(target)===paragraph.text);if(!item)continue;for(const [key,value]of Object.entries(paragraph.style))if(value&&!item.style[key as"marginTop"])item.style[key as"marginTop"]=value;if(paragraph.borderKind&&!item.dataset.borderKind)item.dataset.borderKind=paragraph.borderKind}}
  changed()};
 // Home > Font: the selection is wrapped in a span with the font, quoted ("Kruti Dev 010"), and the
 // inner runs' own fonts are cleared so it applies. The browser's fontName command wrote
 // <font face="Kruti Dev 010">, which the browser reads as CSS and drops (a name part starting with
 // a digit), so choosing Kruti Dev 010 did nothing and the text was saved as Segoe UI.
 const applyFontFamily=(font:string)=>{focusKeepingSelection();const selection=getSelection();if(!selection?.rangeCount||selection.isCollapsed){exec("fontName",font);return}const wrapped=wrapEditorRange(selection.getRangeAt(0),{fontFamily:cssFontFamily(font.replace(/ \((?:Headings|Body)\)$/u,""))});if(!wrapped)return;for(const span of wrapped.spans)clearInnerRunStyles(span,["fontFamily"]);selection.removeAllRanges();selection.addRange(wrapped.range);savedRange.current=wrapped.range;changed()};
 const selectedBlocks=()=>{const range=editorRange();if(!editor.current||!range)return[];return expandListBlocks(selectedEditorBlocks(editor.current,range),range)};
 // Multilevel List: Tab / Increase Indent moves the selected items one level down (1 -> 1.1 -> 1.1.1),
 // Shift+Tab / Decrease Indent one level up, as in Word. False when no multilevel item is selected.
 const changeListLevel=(delta:number)=>{const items=selectedBlocks().filter(block=>block.tagName==="LI"&&(block.dataset.listStyle??block.parentElement?.dataset.listStyle??"").startsWith("multilevel-"));if(!items.length)return false;for(const item of items){const level=Number(item.dataset.listLevel)||1;item.dataset.listLevel=String(Math.min(9,Math.max(1,level+delta)))}changed();return true};
 // Real reported bug (most students lost Q8 "font size 18.5" this way): the
 // ribbon's size box wrapped the selection in an outer span, but every Working
 // Matter run carries its own inline font-size, which won -- the text stayed
 // 12pt. The properties being set are cleared inside the new span, as the
 // Font dialog does.
 const applyRunStyles=(styles:EditorRunStyles)=>{focusKeepingSelection();const selection=getSelection();if(!selection?.rangeCount)return;const wrapped=wrapEditorRange(selection.getRangeAt(0),styles);if(wrapped){for(const span of wrapped.spans)clearInnerRunStyles(span,Object.keys(styles).filter(key=>styles[key as keyof EditorRunStyles]!=null));savedRange.current=wrapped.range;changed();
   // As in Word, the text stays selected after Font Size etc. (changed() tidies the page, which
   // collapsed the range, so the formatted spans are selected again afterwards).
   const spans=wrapped.spans.filter(span=>span.isConnected);if(spans.length){const again=document.createRange();again.setStart(spans[0],0);again.setEnd(spans[spans.length-1],spans[spans.length-1].childNodes.length);const kept=getSelection();kept?.removeAllRanges();kept?.addRange(again);savedRange.current=again.cloneRange()}}};
 // Grow/Shrink start from the size of the first selected character (as Word does), not the
 // paragraph a whole-paragraph selection is anchored on.
 const applyFontStep=(direction:1|-1)=>{restoreSelection();const selection=getSelection(),node=selection?.rangeCount?firstSelectedText(selection.getRangeAt(0))??selection.anchorNode:null,parent=node instanceof Element?node:node?.parentElement,current=Number.parseFloat(parent?getComputedStyle(parent).fontSize:"11")*.75,size=nextWordFontSize(current,direction,capabilities.fontSizeMin,capabilities.fontSizeMax);if(size)applyRunStyles({fontSize:`${size}pt`})};
 // Real Word: a single click on Format Painter copies the current selection's
 // formatting and applies it exactly once to the next click/selection, then
 // turns itself off. A double click keeps it active indefinitely -- apply as
 // many times as needed -- until Format Painter is clicked again (either
 // variant) to turn it off. Clicking either button while already active
 // always turns it off, matching Word's own toggle behavior.
 const activateFormatPainter=(sticky:boolean)=>{
  if(paintMode!=="off"){paintStyle.current=null;setPaintMode("off");setMessage("Format Painter turned off.");return}
  restoreSelection();
  const selection=getSelection(),node=selection?.anchorNode,parent=node instanceof Element?node:node?.parentElement;
  if(!selection?.rangeCount||!parent||selection.isCollapsed){setMessage("Select formatted text first, then choose Format Painter.");return}
  paintStyle.current=snapshotPaintStyle(getComputedStyle(parent));
  setPaintMode(sticky?"sticky":"once");
  setMessage(sticky?"Format Painter active. Click or select text as many times as you like, then choose Format Painter again to stop.":"Format Painter active. Click or select text once to apply the copied formatting.");
 };
 // Real Word: clicking (no drag) with the paint cursor applies the copied
 // formatting to the whole word under the cursor; dragging a selection
 // applies it to exactly that range.
 useEffect(()=>{
  if(paintMode==="off"||!editor.current)return;
  const target=editor.current;
  const onMouseUp=()=>{
   if(!paintStyle.current)return;
   const selection=getSelection();
   if(!selection?.rangeCount||!target.contains(selection.anchorNode))return;
   let range=selection.getRangeAt(0);
   if(range.collapsed){
    try{selection.modify("move","backward","word");selection.modify("extend","forward","word");range=selection.getRangeAt(0)}catch{return}
    if(range.collapsed)return;
   }
   const wrapped=wrapEditorRange(range,paintStyle.current);
   if(wrapped){savedRange.current=wrapped.range;changed()}
   if(paintMode==="once"){paintStyle.current=null;setPaintMode("off");setMessage("Formatting applied.")}
   else setMessage("Formatting applied. Format Painter is still active.");
  };
  target.addEventListener("mouseup",onMouseUp);
  return()=>target.removeEventListener("mouseup",onMouseUp);
 },[paintMode]);
 // The "selection bar": clicking in the page's left margin selects a whole
 // line (single click), paragraph (double), or document (triple) -- the
 // Word-specific counterpart to double/triple-clicking directly on text
 // (which already selects a word/paragraph via native browser behavior, no
 // code needed for that half). Click counting is our own (time + rough Y
 // proximity) rather than the native dblclick/detail mechanism, since a
 // tall paragraph's margin spans many pixels and a real double-click there
 // should still count even if the two clicks land a little apart vertically.
 const handleEditorMouseDown=(event:MouseEvent<HTMLDivElement>)=>{
  if(submitted||!editor.current)return;
  const rect=editor.current.getBoundingClientRect();
  const paddingLeft=Number.parseFloat(getComputedStyle(editor.current).paddingLeft)||0;
  if(event.clientX<rect.left||event.clientX-rect.left>=paddingLeft)return;
  event.preventDefault();
  const now=Date.now(),state=marginClick.current,sameSpot=Math.abs(event.clientY-state.y)<40;
  state.count=sameSpot&&now-state.time<500?state.count+1:1;
  state.time=now;state.y=event.clientY;
  selectByMargin(((state.count-1)%3)+1,event.clientY,rect,paddingLeft);
 };
 const selectByMargin=(count:number,clientY:number,rect:DOMRect,paddingLeft:number)=>{
  if(!editor.current)return;
  editor.current.focus();
  const selection=getSelection();
  if(!selection)return;
  if(count>=3){
   const range=document.createRange();range.selectNodeContents(editor.current);
   selection.removeAllRanges();selection.addRange(range);savedRange.current=range;
   setMessage("Whole document selected.");
   return;
  }
  const probeX=rect.left+paddingLeft+2;
  const withCaretApi=document as Document&{caretPositionFromPoint?:(x:number,y:number)=>{offsetNode:Node;offset:number}|null;caretRangeFromPoint?:(x:number,y:number)=>Range|null};
  let node:Node|null=null,offset=0;
  const position=withCaretApi.caretPositionFromPoint?.(probeX,clientY);
  if(position){node=position.offsetNode;offset=position.offset}
  else{const legacy=withCaretApi.caretRangeFromPoint?.(probeX,clientY);if(legacy){node=legacy.startContainer;offset=legacy.startOffset}}
  if(!node||!editor.current.contains(node))return;
  const collapsed=document.createRange();collapsed.setStart(node,offset);collapsed.setEnd(node,offset);
  selection.removeAllRanges();selection.addRange(collapsed);
  if(count===1){
   try{selection.modify("move","backward","lineboundary");selection.modify("extend","forward","lineboundary")}catch{}
   setMessage("Line selected.");
  }else{
   const anchor=node instanceof Element?node:node.parentElement;
   /* A bulleted / numbered paragraph is its own list item, not the whole list (owner, 13 Dec 2026: Live Exam 28, a
      margin double-click beside one bullet selected all six). */
   const item=anchor?.closest("li");
   const block=item&&editor.current.contains(item)?item as HTMLElement:anchor?[...editor.current.children].find(child=>child.contains(anchor))as HTMLElement|undefined:undefined;
   if(block){const range=document.createRange();range.selectNodeContents(block);selection.removeAllRanges();selection.addRange(range)}
   setMessage("Paragraph selected.");
  }
  if(selection.rangeCount)savedRange.current=selection.getRangeAt(0);
 };
 // The U button is a real toggle (like Word): if every character of the selection is already
 // underlined, clicking it removes the underline; otherwise it applies the chosen style.
 // Real reported bug, caught live via a real graded attempt: applying an
 // underline style to a triple-click-selected WHOLE paragraph right before
 // a list produced a range whose end boundary sat at the very START of the
 // next block (the list's first item), not the end of the clicked
 // paragraph -- a real, live-reproduced browser selection quirk, not
 // specific to this test's content. This function's own hand-rolled
 // surroundContents()/extractContents() span-wrapping had no protection
 // against that: it fully swallowed the next block (leaving a duplicate,
 // emptied clone of it) INSIDE the new underline span -- invisible on
 // screen, but fatal for the model-answer auto-grading this editor also
 // has to support, since a grading rule's target path is an absolute block
 // index and this shifts every later paragraph's identity. An earlier
 // attempt at this fix added a pruneStrayEmptyBlocks repair here, but that
 // only catches an EXTRA top-level sibling -- this exact failure mode
 // nests the duplicate INSIDE the wrapper span instead, so the top-level
 // block count never changes and nothing was left to prune. Now delegates
 // to wrapEditorRange (the same helper Bold/Italic-via-color/Format
 // Painter already share), which clamps the range to the block it started
 // in before ever calling surroundContents/extractContents -- fixing the
 // vulnerability at its one shared source instead of patching each caller.
 const underline=(action:string,value?:string)=>{focusKeepingSelection();const selection=getSelection();if(!selection?.rangeCount||selection.isCollapsed)return;if(action==="toggle"){const toggleRange=selection.getRangeAt(0);if(editor.current&&selectionFullyUnderlined(editor.current,toggleRange)){if(stripUnderline(editor.current,toggleRange)){const kept=getSelection();if(kept)savedRange.current=toggleRange.cloneRange();changed();return}}return underline(value&&value!=="none"?value:"single")}const range=selection.getRangeAt(0),anchor=selection.anchorNode instanceof Element?selection.anchorNode:selection.anchorNode?.parentElement,current=anchor?.closest("[data-underline-style]")as HTMLElement|null;
 // Every underlined piece the selection touches (the selection often starts just before the
 // underline span, in its <b>/<i> wrapper, where closest() finds nothing).
 const intersecting=editor.current?[...editor.current.querySelectorAll<HTMLElement>("[data-underline-style]")].filter(item=>range.intersectsNode(item)&&(range.toString()===""||(item.textContent??"").length>0)):[];
 // The underline the selection actually shows is the innermost one: a word given its own
 // underline inside an underlined paragraph has a nested span, and closest() from the
 // selection's edge could land on the outer one instead.
 const innermost=intersecting.filter(item=>!intersecting.some(other=>other!==item&&item.contains(other)));
 const touched=innermost.length?innermost:current?[current]:[];
 // Word changes the underline of the SELECTED text only: a colour picked for one word inside
 // an underlined paragraph used to recolour the whole paragraph's underline. Split the
 // underline span at the selection's edges first, so only the selected part changes.
 const underlined=action==="color"||action==="thickness"||(action==="words-only"&&value!==undefined)?touched.map(item=>isolateUnderline(item,range)):touched;
 if(underlined.length&&underlined!==touched){const kept=document.createRange();kept.setStartBefore(underlined[0]);kept.setEndAfter(underlined.at(-1)!);getSelection()?.removeAllRanges();getSelection()?.addRange(kept);savedRange.current=kept.cloneRange()}if(action==="none"){document.execCommand("underline",false);if(current){delete current.dataset.underlineStyle;delete current.dataset.underlineColor;delete current.dataset.underlineThickness;delete current.dataset.underlineWordsOnly;current.style.textDecoration="none"}changed();return}if(action==="color"&&value&&/^#[0-9a-f]{6}$/i.test(value)){for(const item of underlined){item.dataset.underlineColor=value;item.style.textDecorationColor=value}if(underlined.length)changed();return}if(action==="thickness"&&value&&/^[1-5]$/.test(value)){for(const item of underlined){item.dataset.underlineThickness=value;item.style.textDecorationThickness=`${value}px`}if(underlined.length)changed();return}// "words-only" with a value is the Words only checkbox (changes existing underlines); without one it is
 // the Words only underline STYLE, which must create the underline like any other style.
 if(action==="words-only"&&value!==undefined){for(const item of underlined){item.dataset.underlineWordsOnly=value==="true"?"true":"false";if(value==="true")item.dataset.underlineStyle="words-only"}if(underlined.length)changed();return}const wrapped=wrapEditorRange(range,{textDecorationLine:"underline",textDecorationStyle:underlineCssStyle(action),textDecorationThickness:action==="thick"?"3px":"auto"},{underlineStyle:action,underlineWordsOnly:String(action==="words-only"),underlineThickness:action==="thick"?"3":""});if(wrapped){savedRange.current=wrapped.range;changed()}};
 // Same surroundContents()/extractContents() block-swallowing vulnerability
 // as underline() above, just never migrated to wrapEditorRange when that
 // fix landed. Delegated now so this caller gets the same clamp-to-block
 // protection instead of carrying its own copy of the fixed bug.
 // Text Effects > Outline: an outline in the colour (drawn as Word does for outlined text); "none" takes it off and restores the text colour.
 const applyOutline=(hex:string,fillHex?:string)=>{focusKeepingSelection();const selection=getSelection();if(!selection?.rangeCount||selection.isCollapsed)return;const range=selection.getRangeAt(0),start=range.startContainer.nodeType===1?range.startContainer as Element:range.startContainer.parentElement,outlined=start?.closest('[data-outline="true"]')as HTMLElement|null,fill=outlined?.dataset.outlineFill??(start?getComputedStyle(start).color:"#000000"),color=/^[0-9A-F]{6}$/.test(hex)?`#${hex}`:null;const wrapped=wrapEditorRange(range,color?{color:"transparent",webkitTextStroke:`1px ${color}`}:{color:fillHex&&/^[0-9A-F]{6}$/i.test(fillHex)?`#${fillHex}`:fill,webkitTextStroke:"0px transparent"},color?{outline:"true",outlineFill:fill}:{outline:"false"});if(wrapped){savedRange.current=wrapped.range;changed()}};
 const insertSafe=(html:string)=>exec("insertHTML",html);
 // Borders -> Horizontal Line: an empty paragraph with a bottom border under the current paragraph. (It used to be an
 // <hr>, which every save turned into a page break -- the saved document had a page break, not a line.)
 // The line goes where the cursor is, as in Word 2013 (15 Dec 2026; before, always after the cursor's paragraph): at
 // the start of a paragraph it comes before the text, at the end after it, in the middle the paragraph is split round
 // it, and an empty paragraph becomes the line. With text selected it goes at the end of the selection (the text is
 // kept). In a list it still goes after the whole list.
 const insertHorizontalLine=()=>{const block=selectedBlocks().at(-1);if(!block||!editor.current){insertSafe('<hr data-block-type="horizontal-rule">');return}const list=block.closest("ul,ol")as HTMLElement|null;const anchor=list??block;if(!editor.current.contains(anchor)||anchor.closest("td,th,header,footer"))return;
  const line=document.createElement("p");line.style.marginTop="0pt";line.style.marginBottom="8pt";let where:"before"|"after"|"replace"|"split"="after";let tail:HTMLElement|null=null;const range=editorRange();
  if(!list&&range&&block.contains(range.endContainer)&&block.dataset.horizontalLine!=="true"){const before=document.createRange();before.selectNodeContents(block);before.setEnd(range.endContainer,range.endOffset);const after=document.createRange();after.selectNodeContents(block);after.setStart(range.endContainer,range.endOffset);
   const filled=(part:Range)=>part.toString().trim()!==""||Boolean(part.cloneContents().querySelector("img,figure,[data-field]"));const hasBefore=filled(before),hasAfter=filled(after);
   where=!hasBefore&&!hasAfter?"replace":!hasBefore?"before":!hasAfter?"after":"split";
   if(where==="split"){tail=block.cloneNode(false)as HTMLElement;tail.append(after.extractContents());block.after(tail)}}
  if(where==="before")anchor.before(line);else if(where==="replace")anchor.replaceWith(line);else anchor.after(line);applyHorizontalLine(line,DEFAULT_HORIZONTAL_LINE);
  // The cursor goes on after the line, as in Word.
  const next=tail??(line.nextElementSibling as HTMLElement|null);if(next&&where!=="after"){const caret=document.createRange();caret.selectNodeContents(next);caret.collapse(true);const selection=getSelection();selection?.removeAllRanges();selection?.addRange(caret);savedRange.current=caret.cloneRange()}
  changed()};
 // Double-click a horizontal line: Format Horizontal Line (Width, Height, Color, Alignment), as in Word 2013.
 const horizontalLineTarget=useRef<HTMLElement|null>(null);
 const openHorizontalLine=(line:HTMLElement)=>{horizontalLineTarget.current=line;setDialog({kind:"horizontalLine",values:readHorizontalLine(line)})};
 // Paragraph > Tabs… (Word 2013): the selected paragraphs' tab stops and the document's Default tab stops.
 const tabBlocks=()=>selectedBlocks().filter(block=>!block.closest("header,footer,table"));
 const openTabs=()=>{const block=tabBlocks()[0];setDialog({kind:"tabs",stops:parseTabStops(block?.dataset.tabStops),defaultStop:Number.parseFloat(editor.current?.dataset.defaultTabStop??"")||DEFAULT_TAB_STOP_CM})};
 const applyTabs=(stops:TabStop[],defaultStop:number)=>{setDialog(null);const page=editor.current;if(!page)return;for(const block of tabBlocks()){if(stops.length)block.dataset.tabStops=formatTabStops(stops);else delete block.dataset.tabStops}if(Math.abs(defaultStop-DEFAULT_TAB_STOP_CM)<0.005)delete page.dataset.defaultTabStop;else page.dataset.defaultTabStop=String(Math.round(defaultStop*100)/100);changed()};
 // The Tab key types a tab in a body paragraph, as in Word (lists, tables and header/footer keep their own Tab).
 const insertTabCharacter=()=>{const page=editor.current,selection=getSelection();if(!page||!selection?.rangeCount)return false;const range=selection.getRangeAt(0);const at=range.startContainer.nodeType===1?range.startContainer as Element:range.startContainer.parentElement;if(!at||!page.contains(at)||at.closest("header,footer,table,figure,[data-horizontal-line]"))return false;range.deleteContents();const tab=makeTabSpan(document);range.insertNode(tab);const after=document.createRange();after.setStartAfter(tab);after.collapse(true);selection.removeAllRanges();selection.addRange(after);savedRange.current=after;changed();return true};
 const formatHorizontalLine=(values:HorizontalLineValues)=>{const line=horizontalLineTarget.current;setDialog(null);if(!line||!editor.current?.contains(line))return;applyHorizontalLine(line,values);changed()};
 // A symbol, date or page number is its own field: the browser would put the
 // next insert (or typing) inside a field the cursor touches, so step out of it
 // before and after inserting one.
 const caretOutOfField=()=>{const selection=getSelection();if(!selection?.rangeCount||!editor.current)return;const range=selection.getRangeAt(0);const node=range.startContainer;const field=(node.nodeType===1?node as Element:node.parentElement)?.closest("[data-field]");if(!field||!editor.current.contains(field))return;const after=document.createRange();after.setStartAfter(field);after.collapse(true);selection.removeAllRanges();selection.addRange(after);savedRange.current=after};
 // A field (date, page number, ...) inserted while a "[Type here]" placeholder is selected replaces
 // that placeholder where it is, as in Word. The browser's insertHTML deleted the placeholder first,
 // which dropped an emptied Three Columns cell and put the field in the next one, with a stray
 // copied background colour.
 const selectedPlaceholder=()=>{const range=getSelection()?.rangeCount?getSelection()!.getRangeAt(0):null;if(!range||!editor.current)return null;const selected=range.startContainer===range.endContainer&&range.endOffset===range.startOffset+1?range.startContainer.childNodes[range.startOffset]:null;const holder=(selected instanceof Element&&selected.matches("[data-placeholder]")?selected:null)??(range.startContainer instanceof Element?range.startContainer:range.startContainer.parentElement)?.closest("[data-placeholder]");return holder&&editor.current.contains(holder)?holder as HTMLElement:null};
 const insertField=(html:string)=>{focusKeepingSelection();const caretRange=getSelection()?.rangeCount?getSelection()!.getRangeAt(0):null;
  // The cursor in an empty header/footer position (after Tab, see headerFooterTab) takes the field directly:
  // the browser's insert command drops it from an empty inline box.
  const emptySpot=caretRange?.collapsed&&caretRange.startContainer instanceof HTMLElement&&caretRange.startContainer.closest("header,footer")&&!(caretRange.startContainer.textContent??"")?caretRange.startContainer:null;
  const placeholder=selectedPlaceholder(),holder=placeholder??emptySpot;if(holder){const template=document.createElement("template");template.innerHTML=html;const nodes=[...template.content.childNodes];if(nodes.length){if(placeholder)holder.replaceWith(...nodes);else holder.append(...nodes);const after=document.createRange();after.setStartAfter(nodes[nodes.length-1]);after.collapse(true);const selection=getSelection();selection?.removeAllRanges();selection?.addRange(after);savedRange.current=after.cloneRange();changed();return}}caretOutOfField();
  // Put into the page directly: the browser insert command copied the surrounding look into the field (a white
  // background, saved as a white highlight) and could drop its data-field marker (a date saved as plain text).
  const range=getSelection()?.rangeCount?getSelection()!.getRangeAt(0):null;
  if(range&&editor.current?.contains(range.startContainer)){const template=document.createElement("template");template.innerHTML=html;const nodes=[...template.content.childNodes];if(nodes.length){range.deleteContents();const fragment=document.createDocumentFragment();fragment.append(...nodes);range.insertNode(fragment);const after=document.createRange();after.setStartAfter(nodes[nodes.length-1]);after.collapse(true);const selection=getSelection();selection?.removeAllRanges();selection?.addRange(after);savedRange.current=after.cloneRange();changed();return}}
  exec("insertHTML",html);caretOutOfField()};
 // Admin document designer only: typing =rand() or =rand(6,3) in an otherwise empty paragraph and pressing Enter
 // replaces that paragraph with generated paragraphs (default 5 of 4 lines; =rand(paragraphs,lines)).
 const handleRandKey=(event:KeyboardEvent<HTMLDivElement>)=>{
  if(!randomText||event.key!=="Enter"||event.shiftKey||submitted||!editor.current)return;
  const selection=getSelection();if(!selection?.rangeCount||!selection.isCollapsed)return;
  let block:Node|null=selection.anchorNode;while(block&&block.parentNode!==editor.current)block=block.parentNode;
  // Usually the paragraph holding the caret; if the text was typed straight into the page (no paragraph yet), that bare text.
  if(!(block instanceof Text)&&!(block instanceof HTMLElement&&/^(P|DIV)$/.test(block.tagName)))return;
  const command=parseRandCommand(block.textContent??"");if(!command)return;
  event.preventDefault();
  const html=generateRandomParagraphs(command.paragraphs,command.lines,randomText.language()).map(text=>`<p>${escapeHtml(text)}</p>`).join("");
  const range=document.createRange();range.selectNode(block);selection.removeAllRanges();selection.addRange(range);savedRange.current=range;
  exec("insertHTML",html);
 };
 const promptValue=(label:string,initial="")=>window.prompt(label,initial)?.trim()??"";
 const clipboard=async(action:"copy"|"cut"|"paste")=>{const range=savedRange.current?.cloneRange();if(action==="paste"){
  // What was copied in this document goes back with its formatting; text copied from elsewhere since
  // then (the system clipboard holds something else) is pasted as plain text.
  // A browser can hold the clipboard request open behind a permission prompt; after a moment the copy
  // made here is used, so Paste never waits.
  let text:string|null=null;try{text=await Promise.race([navigator.clipboard.readText(),new Promise<null>(resolve=>setTimeout(()=>resolve(null),400))])}catch{}
  const own=copied.current,flat=(value:string)=>value.replace(/\s+/gu," ").trim();
  if(range)savedRange.current=range;focusKeepingSelection();
  if(own&&(text===null||flat(text)===flat(own.text))){document.execCommand("insertHTML",false,own.html);setMessage("Pasted.");changed();return}
  if(text!==null){document.execCommand("insertText",false,text);setMessage("Pasted plain text.");changed();return}
  setMessage("Use Ctrl+V to paste text from your clipboard.");return}if(!range||range.collapsed){setMessage(`Nothing selected to ${action}.`);return}const text=range.toString(),own=rememberCopy(range);try{const write=typeof ClipboardItem!=="undefined"&&navigator.clipboard?.write?navigator.clipboard.write([new ClipboardItem({"text/html":new Blob([own.html],{type:"text/html"}),"text/plain":new Blob([text],{type:"text/plain"})})]):navigator.clipboard?.writeText?navigator.clipboard.writeText(text):null;if(write){void write.catch(()=>{});await Promise.race([write,new Promise(resolve=>setTimeout(resolve,400))])}else{restoreSelection();if(!document.execCommand(action,false))throw new Error("Clipboard fallback failed");setMessage(action==="cut"?"Cut to clipboard.":"Copied to clipboard.");if(action==="cut")changed();return}savedRange.current=range;restoreSelection();if(action==="cut"){range.deleteContents();changed()}setMessage(action==="cut"?"Cut to clipboard.":"Copied to clipboard.")}catch{savedRange.current=range;restoreSelection();if(document.execCommand(action,false)){setMessage(action==="cut"?"Cut to clipboard.":"Copied to clipboard.");if(action==="cut")changed()}else{/* The browser refused its clipboard, but the copy is kept here for Paste. */if(action==="cut"){range.deleteContents();changed()}setMessage(action==="cut"?"Cut.":"Copied.")}}};
 const run=(id:string)=>{if(submitted||!allowed(id))return;const map:Record<string,()=>void>={undo:()=>stepHistory(-1),redo:()=>stepHistory(1),cut:()=>{void clipboard("cut")},copy:()=>{void clipboard("copy")},paste:()=>{void clipboard("paste")},increaseFontSize:()=>exec("increaseFontSize"),decreaseFontSize:()=>exec("decreaseFontSize"),bold:()=>exec("bold"),italic:()=>exec("italic"),underline:()=>underline("toggle","single"),strikeThrough:()=>exec("strikeThrough"),doubleStrikeThrough:()=>insertSafe("<span style=\"text-decoration-line:line-through;text-decoration-style:double\">"+escapeHtml(getSelection()?.toString()||"")+"</span>"),superscript:()=>exec("superscript"),subscript:()=>exec("subscript"),changeCase:()=>replaceSelection(changeCase(getSelection()?.toString()??"")),clearCharacterFormatting:()=>exec("removeFormat"),bullets:()=>exec("insertUnorderedList"),numbering:()=>exec("insertOrderedList"),romanNumbering:()=>{exec("insertOrderedList");const list=getSelection()?.anchorNode?.parentElement?.closest("ol");if(list)list.style.listStyleType="upper-roman";changed()},decreaseIndent:()=>exec("outdent"),increaseIndent:()=>exec("indent"),alignLeft:()=>exec("justifyLeft"),alignCenter:()=>exec("justifyCenter"),alignRight:()=>exec("justifyRight"),justify:()=>exec("justifyFull"),selectAll:()=>exec("selectAll"),clearParagraphFormatting:()=>{exec("formatBlock","p");exec("justifyLeft")},pageBreak:()=>insertSafe('<hr data-block-type="page-break" class="my-8 border-t-2 border-dashed border-cyan-500">'),blankPage:()=>insertSafe('<hr data-block-type="page-break"><p><br></p>'),coverPage:()=>{/* As in Word 2013 (13 Dec 2026): a cover page always goes at the start of the document, wherever the cursor is, and a second one replaces the first. Before, it was inserted at the cursor and split that paragraph. */const page=editor.current;if(!page)return;page.querySelectorAll(':scope > [data-block-type="cover-page"]').forEach(old=>{const next=old.nextElementSibling;if(next?.getAttribute("data-block-type")==="page-break")next.remove();old.remove()});const holder=document.createElement("div");holder.innerHTML='<section data-block-type="cover-page"><h1>Document title</h1><p>Subtitle</p></section><hr data-block-type="page-break">';const first=[...page.children].find(child=>child.getAttribute("data-block-type")!=="header")??null;const cover=holder.firstElementChild as HTMLElement,pageBreak=holder.lastElementChild as HTMLElement;page.insertBefore(cover,first);cover.after(pageBreak);const title=cover.querySelector("h1");const selection=getSelection();if(title&&selection){page.focus();const range=document.createRange();range.selectNodeContents(title);selection.removeAllRanges();selection.addRange(range);savedRange.current=range.cloneRange()}changed()},insertTable:()=>setDialog({kind:"insertTable"}),tableRowsColumns:()=>openTableEditDialog(),deleteTable:()=>tableActionAtCursor("remove-table"),insertPicture:()=>imageInput.current?.click(),localClipArt:()=>insertSafe('<figure data-block-type="image" data-local-asset="samradhi-mark"><div role="img" aria-label="Samradhi Classes study emblem" class="rounded-xl border-2 border-cyan-700 p-5 text-center font-bold text-cyan-900">SC · Learn · Practise · Succeed</div><figcaption>Samradhi Classes</figcaption></figure>'),shapes:()=>insertSafe('<span data-block-type="shape" class="inline-block rounded-full border-4 border-cyan-700 px-8 py-4">Shape</span>'),textBox:()=>insertSafe('<aside data-block-type="text-box" class="my-3 border-2 border-cyan-700 p-4">Text box</aside>'),hyperlink:()=>setDialog({kind:"hyperlink",text:getSelection()?.toString()??""}),bookmark:()=>setDialog({kind:"bookmark",names:[...(editor.current?.querySelectorAll<HTMLElement>("[data-bookmark]")??[])].map(node=>node.dataset.bookmark??"").filter(Boolean)}),crossReference:()=>{const name=safeId(promptValue("Bookmark to reference:"));if(name)insertSafe(`<a href="#bookmark-${name}">See ${escapeHtml(name)}</a>`)},header:()=>setDialog({kind:"headerFooterGallery",which:"header",hasExisting:Boolean(editor.current?.querySelector("header")),customStyles:loadCustomHeaderFooterStyles("header")}),footer:()=>setDialog({kind:"headerFooterGallery",which:"footer",hasExisting:Boolean(editor.current?.querySelector("footer")),customStyles:loadCustomHeaderFooterStyles("footer")}),pageNumber:()=>setDialog({kind:"pageNumber",position:insideHeaderFooter==="header"?"top":"bottom",alignment:"center",style:"plain",format:"1",startAt:"1"}),dateTime:()=>setDialog({kind:"dateTime"}),horizontalLine:()=>insertHorizontalLine(),symbol:()=>setDialog({kind:"symbol"}),specialCharacters:()=>setDialog({kind:"symbol"}),sectionBreak:()=>insertSafe('<hr data-block-type="section-break" class="my-8 border-double">'),lineNumbers:()=>toggleEditorClass("editor-line-numbers"),hyphenation:()=>toggleStyle("hyphens","auto"),wordCount:()=>counts(),characterCount:()=>counts(),spelling:()=>{if(editor.current){editor.current.spellcheck=!editor.current.spellcheck;setMessage(`Spelling indicator ${editor.current.spellcheck?"enabled":"disabled"}.`)}},showOriginal:()=>setShowOriginal(value=>!value),compareCurrent:()=>compare(),restoreAutosave:()=>restore(),clearSelectionFormatting:()=>exec("removeFormat"),printLayout:()=>viewMode("print"),fullScreenReading:()=>viewMode("reading"),webLayout:()=>viewMode("web"),outlineView:()=>viewMode("outline"),draftView:()=>viewMode("draft"),ruler:()=>toggleView("ruler"),gridlines:()=>toggleView("gridlines"),documentMap:()=>toggleView("documentMap"),thumbnails:()=>toggleView("thumbnails"),formattingMarks:()=>toggleView("formattingMarks"),viewFormattingMarks:()=>toggleView("formattingMarks"),statusBar:()=>toggleView("statusBar"),zoom100:()=>setView(v=>({...v,zoom:100})),onePage:()=>setView(v=>({...v,zoom:measuredFit("height")})),twoPages:()=>setView(v=>({...v,zoom:measuredFit("twoPage")})),pageWidth:()=>setView(v=>({...v,zoom:measuredFit("width")})),find:()=>find(false),replace:()=>find(true),reviewFind:()=>find(false),reviewReplace:()=>find(true),leftIndent:()=>measure("marginLeft","Left indent in inches:",0),rightIndent:()=>measure("marginRight","Right indent in inches:",0),layoutIndents:()=>measure("marginLeft","Left indent in inches:",0),lineSpacing:()=>measure("lineHeight","Line spacing:",1.15),layoutLineSpacing:()=>measure("lineHeight","Line spacing:",1.15),paragraphSpacing:()=>{if(allowed("paragraphDialog"))map.paragraphDialog();else setDialog({kind:"lineSpacingOptions",before:"0",after:"8",specialIndentMode:"none",specialIndentAmount:"0.5"})},layoutSpacing:()=>{if(allowed("paragraphDialog"))map.paragraphDialog();else setDialog({kind:"lineSpacingOptions",before:"0",after:"8",specialIndentMode:"none",specialIndentAmount:"0.5"})},shading:()=>color("backColor"),borders:()=>toggleStyle("border","1px solid #0e7490"),watermark:()=>setDialog({kind:"watermark",values:currentWatermark()}),pageColor:()=>setDialog({kind:"pageColor",value:"#ffffff"}),pageBorders:()=>setDialog({kind:"paragraphBorders",initial:paragraphBorderValues(),tab:"page"}),zoom:()=>setDialog({kind:"zoom",value:String(view.zoom)}),fontDialog:()=>{const fontCells=cellSelection.current.filter(cell=>cell.isConnected);let fontRange:Range|null=null;if(fontCells.length){fontRange=document.createRange();fontRange.selectNodeContents(fontCells[0])}else{restoreSelection();const selection=getSelection();fontRange=selection?.rangeCount?selection.getRangeAt(0):null}const node=fontRange?firstSelectedText(fontRange)??fontRange.startContainer:null;const parent=node instanceof Element?node:node?.parentElement;const style=parent?getComputedStyle(parent):null;const underlineNode=parent?.closest("[data-underline-style]")as HTMLElement|undefined;const charScaleNode=parent?.closest("[data-char-scale]")as HTMLElement|undefined;const charSpacingNode=parent?.closest("[data-char-spacing]")as HTMLElement|undefined;const charPositionNode=parent?.closest("[data-char-position]")as HTMLElement|undefined;const kerningNode=parent?.closest("[data-kerning-enabled]")as HTMLElement|undefined;setDialog({kind:"font",bold:style?Number(style.fontWeight)>=600:false,italic:style?.fontStyle==="italic",fontFamily:(()=>{for(let at:Element|null|undefined=parent;at&&at!==editor.current;at=at.parentElement)if((at as HTMLElement).style?.fontFamily||at.getAttribute("face"))return approvedFont(style?.fontFamily??"")??"";return"Calibri (Body)"})(),fontSize:style?String(Math.round(Number.parseFloat(style.fontSize)*.75*2)/2):"11",color:approvedColor(style?.color??"")?`#${approvedColor(style?.color??"")}`:"#000000",underlineStyle:(style?.textDecorationLine.includes("underline")||Boolean(underlineNode&&editor.current?.contains(underlineNode)&&getComputedStyle(underlineNode).textDecorationLine.includes("underline"))||Boolean(parent?.closest("u")&&editor.current?.contains(parent.closest("u"))))?underlineNode?.dataset.underlineStyle??"single":"none",underlineColor:underlineNode?.dataset.underlineColor?`#${underlineNode.dataset.underlineColor.replace("#","")}`:"",strike:Boolean(style?.textDecorationLine.includes("line-through")&&style.textDecorationStyle!=="double"),doubleStrike:Boolean(style?.textDecorationLine.includes("line-through")&&style.textDecorationStyle==="double"),superscript:Boolean(parent&&editor.current&&nearestVerticalAlign(parent,editor.current)==="super"),subscript:Boolean(parent&&editor.current&&nearestVerticalAlign(parent,editor.current)==="sub"),smallCaps:effectOn(parent,'small-caps'),allCaps:effectOn(parent,'all-caps'),hidden:effectOn(parent,'hidden'),outline:effectOn(parent,'outline'),emboss:effectOn(parent,'emboss'),textEffects:readTextEffects(parent??null),charScale:charScaleNode?.dataset.charScale??"100",charSpacing:charSpacingNode?.dataset.charSpacing??"0",charPosition:charPositionNode?.dataset.charPosition??"0",kerningEnabled:kerningNode?.dataset.kerningEnabled==="true",kerningMin:kerningNode?.dataset.kerningMin??"0"})},paragraphDialog:()=>{const block=selectedBlocks()[0];/* The alignment the paragraph really has (Align Right/Center/Justify on the ribbon can set it on an inner element): the dialog showed Left and its OK put every paragraph back to Left. */const shownAlign=block?(block.style.textAlign||getComputedStyle(block).textAlign||"left").replace(/^start$/,"left").replace(/^end$/,"right"):"left";setDialog({kind:"paragraph",alignment:["left","center","right","justify"].includes(shownAlign)?shownAlign:"left",marginLeft:String(block?Math.abs(parseInches(block.style.marginLeft)):0),marginRight:String(block?Math.abs(parseInches(block.style.marginRight)):0),specialIndentMode:block?.dataset.specialIndentMode??"none",specialIndentAmount:block?.dataset.specialIndentAmount?String(Math.abs(parseInches(block.dataset.specialIndentAmount))):"0.5",spaceBefore:String(block?Math.abs(Number.parseFloat(block.style.marginTop))||0:0),spaceAfter:String(block?(block.style.marginBottom?Math.abs(Number.parseFloat(block.style.marginBottom))||0:shownSpacing(block).after):8),lineSpacing:block?.style.lineHeight||(block?shownSpacing(block).line:"1.15"),hyphens:block?.style.hyphens==="auto",lineNumbers:Boolean(block?.classList.contains("editor-line-numbers"))})}};map[id]?.();};
 useEffect(()=>{runRef.current=run});
 const toggleView=(key:keyof ViewState)=>setView(current=>({...current,[key]:!current[key]}));const viewMode=(mode:ViewState["mode"])=>setView(current=>({...current,mode}));
 const replaceSelection=(text:string)=>exec("insertText",text);const toggleEditorClass=(name:string)=>{const blocks=selectedBlocks();for(const block of blocks)block.classList.toggle(name);if(blocks.length)changed()};const pageStyle=(key:keyof CSSStyleDeclaration,value:string)=>{if(editor.current)(editor.current.style[key] as string)=value;changed()};const toggleStyle=(key:keyof CSSStyleDeclaration,value:string)=>{const blocks=selectedBlocks();for(const block of blocks)(block.style[key]as string)=(block.style[key]as string)?"":value;if(blocks.length)changed()};
 const measure=(key:"marginLeft"|"marginRight"|"lineHeight",label:string,fallback:number)=>{const value=bounded(promptValue(label,String(fallback)),key==="lineHeight"?.5:0,key==="lineHeight"?5:10),blocks=selectedBlocks();for(const block of blocks)block.style[key]=key==="lineHeight"?String(value):`${value}in`;if(blocks.length)changed()};
 const color=(command:string)=>{const value=promptValue("Enter a safe hex color:","#fff59d");if(/^#[0-9a-f]{6}$/i.test(value))exec(command,value)};
 // ---- Find and Replace (Word 2013 behaviour; see lib/word-find-engine.ts) ----
 const highlightApi=():{set:(name:string,value:unknown)=>void;delete:(name:string)=>void}|null=>{const css=(globalThis as unknown as{CSS?:{highlights?:{set:(name:string,value:unknown)=>void;delete:(name:string)=>void}}}).CSS;return css?.highlights??null};
 const paintHighlight=(name:string,ranges:Range[])=>{const api=highlightApi(),Ctor=(globalThis as unknown as{Highlight?:new(...ranges:Range[])=>unknown}).Highlight;if(!api||!Ctor)return;if(ranges.length)api.set(name,new Ctor(...ranges));else api.delete(name)};
 // Find In (Current Selection / Main Document) selects every match, as in Word, and the next
 // formatting command (font, size, colour, highlight, bold, underline, Font dialog...) applies to
 // ALL of them -- e.g. Any Letter (^$) selects every letter but not the spaces. Kept as text
 // offsets: formatting never changes the text, so they stay valid while each match is formatted.
 const hindiDocument=documentLanguage==="Hindi";
 const findSelection=useRef<{index:number;length:number}[]|null>(null);
 const findSelectionRanges=()=>{const root=editor.current;if(!root||!findSelection.current)return[];const{segments}=buildDocumentText(root);return findSelection.current.map(span=>rangeForMatch(segments,span.index,span.length)).filter((range):range is Range=>Boolean(range))};
 const dropFindSelection=()=>{if(!findSelection.current)return;findSelection.current=null;paintHighlight("word-find-selected",[])};
 const clearFindHighlights=(keepSelection=false)=>{paintHighlight("word-find-all",[]);paintHighlight("word-find-current",[]);if(keepSelection&&findSelection.current)return;findSelection.current=null;paintHighlight("word-find-selected",[])};
 const collectMatches=(needle:string,options:FindEngineOptions,scope:"selection"|"document")=>{
  const root=editor.current;if(!root)return{matches:[] as TextMatch[],segments:[] as Segment[],text:"",krutiDev:false};
  const{text,segments}=buildDocumentText(root);
  let matches:TextMatch[]=!needle&&options.format?formatOnlyMatches(segments,root,options.format):findMatches(text,needle,options);
  // Hindi test: Kruti Dev keys typed in Find what ("fdlku") find the Devanagari they stand for (किसान)
  // when the keys themselves are not in the document; Replace then converts Replace with the same way.
  let krutiDev=false;
  const unicodeNeedle=hindiDocument&&needle&&!matches.length&&!options.wildcards?krutiDevKeysAsUnicode(needle):null;
  if(unicodeNeedle){const converted=findMatches(text,unicodeNeedle,options);if(converted.length){matches=converted;krutiDev=true}}
  if(needle&&options.format){const format=options.format;matches=matches.filter(match=>matchSatisfiesFormat(segments,root,match.index,match.length,format))}
  const scopeRange=scope==="selection"?findScopeRange.current:null;
  if(scopeRange)matches=matches.filter(match=>{const range=rangeForMatch(segments,match.index,match.length);return Boolean(range)&&scopeRange.compareBoundaryPoints(Range.START_TO_START,range!)<=0&&scopeRange.compareBoundaryPoints(Range.END_TO_END,range!)>=0});
  return{matches,segments,text,krutiDev}
 };
 // Word counts every match (Any Letter ^$ is ONE letter, so a paragraph is ~715 items, as in Word);
 // when matches touch, the number of words they make is added in brackets: "(129 words)".
 const countMatches=(matches:TextMatch[],text:string)=>{let groups=0,end=-1;for(const match of matches){if(match.index!==end)groups++;end=match.index+match.length}void text;return{total:matches.length,words:groups<matches.length?` (${groups} word${groups===1?"":"s"})`:""}};
 const selectMatch=(range:Range)=>{const selection=getSelection();selection?.removeAllRanges();selection?.addRange(range);savedRange.current=range.cloneRange();paintHighlight("word-find-current",[range.cloneRange()]);const target=range.startContainer instanceof Element?range.startContainer:range.startContainer.parentElement;target?.scrollIntoView({block:"center"})};
 // Returns the user-facing message for the dialog.
 const findNext=(needle:string,options:FindEngineOptions,scope:"selection"|"document"):string=>{
  if(!editor.current)return"";dropFindSelection();
  const{matches,segments}=collectMatches(needle,options,scope);
  const where=scope==="selection"?" in the selection":"";
  if(!matches.length)return`Search text not found${where}.`;
  const active=(()=>{const selection=getSelection();return selection?.rangeCount&&editor.current.contains(selection.anchorNode)?selection.getRangeAt(0):savedRange.current})();
  const ranges=matches.map(match=>rangeForMatch(segments,match.index,match.length));
  let pick=-1;
  if(options.direction==="up"){for(let i=ranges.length-1;i>=0;i--){const range=ranges[i];if(range&&(!active||active.compareBoundaryPoints(Range.END_TO_START,range)>=0)){pick=i;break}}if(pick<0&&options.direction==="up")return`Reached the beginning of the document${where}.`}
  else{for(let i=0;i<ranges.length;i++){const range=ranges[i];if(range&&(!active||active.compareBoundaryPoints(Range.START_TO_END,range)<=0)){pick=i;break}}if(pick<0){if(options.direction==="down")return`Reached the end of the document${where}.`;pick=ranges.findIndex(Boolean)}}
  const chosen=ranges[pick];if(!chosen)return`Search text not found${where}.`;
  selectMatch(chosen);
  return`Found match ${pick+1} of ${matches.length}${where}.`
 };
 // Word 2013's Find In (Main Document / Current Selection) SELECTS every match -- grey, like a
 // selection, not Reading Highlight's yellow -- and reports "Word found N items matching this
 // criteria." Browsers allow only one selection range, so the matches are painted as a selection
 // and the real selection is put on the first one.
 const selectAllMatches=(needle:string,options:FindEngineOptions,scope:"selection"|"document"):string=>{
  const{matches,segments,text}=collectMatches(needle,options,scope);
  const ranges=matches.map(match=>rangeForMatch(segments,match.index,match.length)).filter((range):range is Range=>Boolean(range));
  clearFindHighlights();
  if(!ranges.length)return`Search text not found${scope==="selection"?" in the selection":""}.`;
  paintHighlight("word-find-selected",ranges);
  const spans:{index:number;length:number}[]=[];for(const match of matches){const last=spans[spans.length-1];if(last&&last.index+last.length===match.index)last.length+=match.length;else spans.push({index:match.index,length:match.length})}
  findSelection.current=spans;
  const selection=getSelection();selection?.removeAllRanges();selection?.addRange(ranges[0].cloneRange());savedRange.current=ranges[0].cloneRange();
  const counted=countMatches(matches,text);return`Word found ${counted.total} item${counted.total===1?"":"s"} matching this criteria.${counted.words}`
 };
 const highlightAll=(needle:string,options:FindEngineOptions,scope:"selection"|"document"):string=>{
  dropFindSelection();
  const{matches,segments,text}=collectMatches(needle,options,scope);
  const ranges=matches.map(match=>rangeForMatch(segments,match.index,match.length)).filter((range):range is Range=>Boolean(range));
  if(!ranges.length){clearFindHighlights();return"Search text not found."}
  paintHighlight("word-find-all",ranges);
  const counted=countMatches(matches,text);return`${counted.total} match${counted.total===1?"":"es"} highlighted.${counted.words}`
 };
 // Replace one match with the (expanded) replacement text, through the editor's own commands so
 // formatting is inherited and undo works. A ^p in the replacement becomes a real paragraph break.
 const applyReplaceFormat=(range:Range,format:ReplaceFormat)=>{
  const selection=getSelection();selection?.removeAllRanges();selection?.addRange(range);savedRange.current=range.cloneRange();
  if(format.font&&Object.keys(format.font).length)applyFontValues({...BLANK_FONT_VALUES,...format.font},{boldChanged:"bold"in format.font,italicChanged:"italic"in format.font,underlineChanged:"underlineStyle"in format.font||"underlineColor"in format.font});
  if(format.highlight)exec("backColor",format.highlight);
 };
 const replaceMatch=(range:Range,replacementText:string,format?:ReplaceFormat|null)=>{
  if(format&&(format.font||format.highlight)){
   if(replacementText===""){applyReplaceFormat(range,format);return}
   if(!/[\r\v\f]/.test(replacementText)){range.deleteContents();const node=document.createTextNode(replacementText);range.insertNode(node);const inserted=document.createRange();inserted.selectNodeContents(node);applyReplaceFormat(inserted,format);changed();return}
  }
  const selection=getSelection();selection?.removeAllRanges();selection?.addRange(range);savedRange.current=range.cloneRange();
  const parts=replacementText.split(/([\r\v\f])/);
  let first=true;
  for(const part of parts){
   if(part==="\r"){exec("insertParagraph");first=false;continue}
   if(part==="\v"){exec("insertLineBreak");first=false;continue}
   if(part==="\f"){insertSafe('<hr data-block-type="page-break" class="my-8 border-t-2 border-dashed border-cyan-500">');first=false;continue}
   if(part)exec("insertText",part);else if(first&&!range.collapsed)exec("delete");
   first=false
  }
 };
 const runFindNext=(needle:string,options:FindEngineOptions,scope:"selection"|"document"):string=>{if(!needle&&!options.format)return"Type something in Find what.";return findNext(needle,options,scope)};
 const runReplaceOne=(needle:string,replacement:string,options:FindEngineOptions,scope:"selection"|"document",replaceFormat:ReplaceFormat|null=null):string=>{
  if(!needle&&!options.format)return"Type something in Find what.";
  if(submitted)return"";
  const{matches,segments,text,krutiDev}=collectMatches(needle,options,scope);
  if(krutiDev)replacement=krutiDevKeysAsUnicode(replacement)??replacement;
  const selection=getSelection();const active=selection?.rangeCount&&editor.current?.contains(selection.anchorNode)?selection.getRangeAt(0):null;
  if(active){for(const match of matches){const range=rangeForMatch(segments,match.index,match.length);if(range&&active.compareBoundaryPoints(Range.START_TO_START,range)===0&&active.compareBoundaryPoints(Range.END_TO_END,range)===0){replaceMatch(range,expandReplacement(replacement,{text:text.slice(match.index,match.index+match.length),groups:match.groups},options),replaceFormat);break}}}
  return findNext(needle,options,scope)
 };
 const runReplaceAll=(needle:string,replacement:string,options:FindEngineOptions,scope:"selection"|"document",replaceFormat:ReplaceFormat|null=null):string=>{
  if(!needle&&!options.format)return"Type something in Find what.";
  if(!editor.current||submitted)return"";
  clearFindHighlights();
  const{matches,segments,text,krutiDev}=collectMatches(needle,options,scope);
  if(!matches.length)return`Search text not found${scope==="selection"?" in the selection":""}.`;
  if(krutiDev)replacement=krutiDevKeysAsUnicode(replacement)??replacement;
  // Last match first, so earlier text positions stay the same while the document changes. Each
  // match's range is found again just before it is replaced: a range worked out up front went
  // stale as soon as an edit rebuilt its text node, so a format-only Replace All (Find ^$, Replace
  // with nothing + Highlight) formatted only the last letter of each piece of text. Matches that
  // touch are formatted together (the letters of a word become one piece) when nothing is typed.
  void segments;
  const plan=matches.map(match=>({index:match.index,length:match.length,text:expandReplacement(replacement,{text:text.slice(match.index,match.index+match.length),groups:match.groups},options)}));
  const steps:typeof plan=[];for(const item of plan){const last=steps[steps.length-1];if(last&&item.text===""&&last.text===""&&replaceFormat&&last.index+last.length===item.index)last.length+=item.length;else steps.push({...item})}
  let count=0;
  for(let i=steps.length-1;i>=0;i--){const item=steps[i];const range=rangeForMatch(buildDocumentText(editor.current).segments,item.index,item.length);if(!range)continue;replaceMatch(range,item.text,replaceFormat)}
  count=plan.length;void count;
  // Word 2013's own messages after Replace All.
  const counted=countMatches(matches,text),made=`${counted.total} replacement${counted.total===1?"":"s"}`;
  if(scope==="selection"){
   // As in Word 2013: after the selection, offer the rest of the document. Without this, students who had text
   // selected replaced only part of it (Live Exam 15, Hindi Test 19 Q8: "Rain" left by 16+ students, 30 Nov 2026).
   const done=`Word has completed its search of the selection and has made ${made}.${counted.words}`;
   const rest=collectMatches(needle,options,"document").matches.length;
   if(rest>0&&window.confirm(`${done}\n\nDo you want to search the remainder of the document?`)){findScopeRange.current=null;const more=runReplaceAll(needle,replacement,options,"document",replaceFormat);return `${done} ${more}`}
   return done;
  }
  return `All done. We made ${made}.${counted.words}`
 };
 const find=(replace:boolean)=>{
  const bookmarks=editor.current?[...editor.current.querySelectorAll("[data-bookmark]")].map(element=>(element as HTMLElement).dataset.bookmark).filter((value):value is string=>Boolean(value)):[];
  // Captured now, while the document's own selection is still live -- by
  // the time the admin types into this dialog's inputs and clicks Find
  // Next/Replace/Replace All, getSelection() no longer reflects it.
  const selection=getSelection();
  const scopeRange=selection&&selection.rangeCount&&!selection.isCollapsed&&editor.current&&editor.current.contains(selection.anchorNode)&&editor.current.contains(selection.focusNode)?selection.getRangeAt(0).cloneRange():null;
  findScopeRange.current=scopeRange;
  // As in Word, a short selection inside one paragraph (a word or phrase) goes into Find what and
  // the whole document is searched; only a longer selection becomes the place to search.
  const selected=scopeRange?scopeRange.toString():"";
  const blockOf=(node:Node)=>(node instanceof Element?node:node.parentElement)?.closest("p,li,td,th,h1,h2,h3,h4,h5,h6");
  const selectionIsQuery=Boolean(scopeRange)&&selected.trim()!==""&&selected.length<=255&&!/[\r\n]/.test(selected)&&blockOf(scopeRange!.startContainer)===blockOf(scopeRange!.endContainer);
  setDialog({kind:"findReplace",mode:replace?"replace":"find",query:selectionIsQuery?selected:query,selectionIsQuery,replacement:"",matchCase:false,wholeWord:false,wildcards:false,matchPrefix:false,matchSuffix:false,ignorePunctuation:false,ignoreWhitespace:false,formatHighlight:false,bookmarks,hadSelection:Boolean(scopeRange),highlightColor:lastHighlight.current});
 };
 const goToTarget=(kind:string,value:string)=>{
  if(!editor.current)return;
  if(kind==="page"){
   const marks=[...editor.current.querySelectorAll('[data-block-type="page-break"]')]as HTMLElement[];
   const page=Math.max(1,Math.round(Number(value))||1);
   if(page<=1){editor.current.scrollIntoView({block:"start",behavior:"smooth"});setMessage("Moved to page 1.");return}
   const mark=marks[page-2];
   if(!mark){setMessage(marks.length?`This document only has ${marks.length+1} pages.`:"This document has no manual page breaks.");return}
   mark.scrollIntoView({block:"start",behavior:"smooth"});setMessage(`Moved to page ${page}.`);
   return;
  }
  if(kind==="table"){
   const tables=[...editor.current.querySelectorAll("table")]as HTMLElement[];
   const index=Math.max(1,Math.round(Number(value))||1)-1;
   const table=tables[index];
   if(!table){setMessage(tables.length?`This document only has ${tables.length} table${tables.length===1?"":"s"}.`:"This document has no tables.");return}
   table.scrollIntoView({block:"center",behavior:"smooth"});setMessage(`Moved to table ${index+1}.`);
   return;
  }
  if(kind==="bookmark"){
   if(!value){setMessage("Choose a bookmark.");return}
   const target=editor.current.querySelector(`[data-bookmark="${CSS.escape(value)}"]`)as HTMLElement|null;
   if(!target){setMessage(`Bookmark "${value}" was not found.`);return}
   target.scrollIntoView({block:"center",behavior:"smooth"});setMessage(`Moved to bookmark "${value}".`);
   return;
  }
  setMessage("This item isn't applicable to this exam tool's document model.");
 };
 const applyLineSpacingOptions=(before:string,after:string,specialIndentMode:string,specialIndentAmount:string)=>{const b=bounded(before,0,500),a=bounded(after,0,500),amount=bounded(specialIndentAmount,0,10),blocks=selectedBlocks();for(const block of blocks){block.style.marginTop=`${b}pt`;block.style.marginBottom=`${a}pt`;if(specialIndentMode==="none"){delete block.dataset.specialIndentMode;delete block.dataset.specialIndentAmount;block.style.textIndent=""}else{block.dataset.specialIndentMode=specialIndentMode;block.dataset.specialIndentAmount=`${amount}in`;block.style.textIndent=specialIndentMode==="hanging"?`-${amount}in`:`${amount}in`}}setDialog(null);if(blocks.length)changed()};
 const counts=()=>{const text=editor.current?.innerText??"";setMessage(`${text.trim().split(/\s+/u).filter(Boolean).length} words · ${text.length} characters.`)};const compare=()=>{const before=original.paragraphs.map(matterText).join(" ");const after=editor.current?.innerText??"";setMessage(`${Math.abs(after.length-before.length)} character difference from the original matter.`)};
 const restore=()=>{if(!lastAutosave.current){setMessage("No autosave is available in this browser session.");return}if(confirm("Restore the last successful autosave? Current unsaved changes will be replaced.")){renderStructuredSnapshot(editor.current,lastAutosave.current);setStatus("Restored last autosave")}};
 const safeLink=()=>{const href=promptValue("Link URL (https, http, mailto, or #bookmark):","https://");if(!/^(?:https?:\/\/|mailto:|#)[^\s]+$/i.test(href)){setMessage("That link protocol is not allowed.");return}const label=getSelection()?.toString()||href;insertSafe(`<a href="${escapeHtml(href)}" rel="noopener noreferrer">${escapeHtml(label)}</a>`)};
 const openTableEditDialog=()=>{const anchor=getSelection()?.anchorNode?.parentElement;const table=anchor?.closest("table")as HTMLTableElement|null;if(!table){setMessage("Place the cursor inside a table first.");return}const cell=anchor?.closest("td,th")as HTMLTableCellElement|null;const row=cell?.closest("tr")as HTMLTableRowElement|null;dialogTableRef.current={table,rowIndex:row?row.rowIndex:table.rows.length-1,cellIndex:cell?cell.cellIndex:(table.rows[0]?.cells.length??1)-1};setDialog({kind:"tableEdit"})};
 const applyTableAction=(table:HTMLTableElement,rowIndex:number,cellIndex:number,action:string)=>{if(action==="add-row-above"||action==="add-row-below"){const cells=table.rows[0]?.cells.length??1;const newRow=table.insertRow(action==="add-row-above"?rowIndex:rowIndex+1);for(let index=0;index<cells;index++)newRow.insertCell().innerHTML="<br>"}else if(action==="remove-row"&&table.rows.length>1){table.deleteRow(rowIndex)}else if(action==="add-column-left"||action==="add-column-right"){for(const tableRow of table.rows)tableRow.insertCell(action==="add-column-left"?cellIndex:cellIndex+1).innerHTML="<br>"}else if(action==="remove-column"&&(table.rows[0]?.cells.length??0)>1){for(const tableRow of table.rows)if(tableRow.cells.length>cellIndex)tableRow.deleteCell(cellIndex)}else if(action==="remove-table"){table.remove();setInsideTable(false)}changed()};
 const runTableEdit=(action:string)=>{const context=dialogTableRef.current;setDialog(null);if(!context)return;applyTableAction(context.table,context.rowIndex,context.cellIndex,action)};
 // Word 2013's Table Tools: Select Row / Column / Table, and the Layout tab's
 // 3x3 Alignment grid. A browser selection is one contiguous range, so a column
 // (or any set of cells) cannot be selected natively -- the chosen cells are
 // remembered here, shaded like a selection, and every formatting command,
 // colour, font, size and the Font dialog is then applied to each of them in
 // turn. Clicking or typing in the document clears it, as in Word.
 const cellSelection=useRef<HTMLTableCellElement[]>([]);
 const activeCellRef=useRef<HTMLTableCellElement|null>(null),focusCellRef=useRef<HTMLTableCellElement|null>(null),dialogTableCtx=useRef<{table:HTMLTableElement;cell:HTMLTableCellElement;cells:HTMLTableCellElement[]}|null>(null),convertParagraphs=useRef<HTMLElement[]>([]);
 const setCellSelection=(cells:HTMLTableCellElement[])=>{for(const cell of cellSelection.current)cell.classList.remove("word-cell-selected");cellSelection.current=cells;for(const cell of cells)cell.classList.add("word-cell-selected")};
 const cursorCell=()=>{const node=editorRange()?.startContainer;const element=node instanceof Element?node:node?.parentElement;return element?.closest("td,th")as HTMLTableCellElement|null};
 // The table cells an Align button applies to: the selected cells, else the cells the text selection covers, else the
 // cell the cursor is in. None when the selection is outside any table (then the paragraphs are aligned).
 const alignTargetCells=():HTMLTableCellElement[]=>{
  // Selected cells (a click anywhere in the document clears them, see the editor's onMouseDown). After a drag across
  // cells the text cursor can be outside the table, so the selected cells come first.
  const selected=cellSelection.current.filter(cell=>cell.isConnected);if(selected.length)return selected;const range=editorRange();if(!range)return [];const start=range.startContainer instanceof Element?range.startContainer:range.startContainer.parentElement,end=range.endContainer instanceof Element?range.endContainer:range.endContainer.parentElement;const table=start?.closest("table");if(!table||end?.closest("table")!==table)return [];const covered=[...table.querySelectorAll("td,th")].filter(cell=>range.intersectsNode(cell))as HTMLTableCellElement[];if(covered.length)return covered;const here=cursorCell();return here?[here]:[]};
 const selectTablePart=(kind:"row"|"column"|"table")=>{const cell=cursorCell();const table=cell?.closest("table")as HTMLTableElement|null;if(!cell||!table){setMessage("Place the cursor inside a table first.");return}const row=cell.parentElement as HTMLTableRowElement;const cells=kind==="row"?[...row.cells]:kind==="column"?[...table.rows].map(tableRow=>tableRow.cells[cell.cellIndex]).filter((item):item is HTMLTableCellElement=>Boolean(item)):[...table.rows].flatMap(tableRow=>[...tableRow.cells]);setCellSelection(cells);const range=document.createRange();range.selectNodeContents(cells[0]);savedRange.current=range;const selection=getSelection();selection?.removeAllRanges();selection?.addRange(range);setMessage(`${kind==="row"?"Row":kind==="column"?"Column":"Table"} selected (${cells.length} cell${cells.length===1?"":"s"}). Formatting now applies to every selected cell.`)};
 // Selecting table cells as in Word 2013:
 //  * drag from one cell into another -> that rectangle of cells (drag down the first column = the
 //    column). Followed on the whole document while the button is down, and clamped to the table,
 //    so leaving the table or the page while dragging never falls back to the browser's own text
 //    selection (which ran through every cell of every row);
 //  * click just above a column -> the column; just left of a row -> the row;
 //  * the table handle at the top-left corner -> the whole table.
 const cellDrag=useRef<{table:HTMLTableElement;anchor:HTMLTableCellElement;stop:()=>void}|null>(null);
 const selectCells=(cells:HTMLTableCellElement[],what:string)=>{if(!cells.length)return;setCellSelection(cells);const range=document.createRange();range.selectNodeContents(cells[0]);range.collapse(true);const selection=getSelection();selection?.removeAllRanges();selection?.addRange(range);savedRange.current=range.cloneRange();setMessage(`${what} selected (${cells.length} cell${cells.length===1?"":"s"}). Formatting now applies to every selected cell.`)};
 const cellAtPoint=(table:HTMLTableElement,x:number,y:number)=>{const rows=[...table.rows];if(!rows.length)return null;const row=rows.find(item=>y<item.getBoundingClientRect().bottom)??rows[rows.length-1];const cells=[...row.cells];if(!cells.length)return null;return cells.find(item=>x<item.getBoundingClientRect().right)??cells[cells.length-1]};
 const cellRectangle=(table:HTMLTableElement,from:HTMLTableCellElement,to:HTMLTableCellElement)=>{const rowOf=(item:HTMLTableCellElement)=>(item.parentElement as HTMLTableRowElement).rowIndex;const top=Math.min(rowOf(from),rowOf(to)),bottom=Math.max(rowOf(from),rowOf(to)),left=Math.min(from.cellIndex,to.cellIndex),right=Math.max(from.cellIndex,to.cellIndex);return[...table.rows].slice(top,bottom+1).flatMap(row=>[...row.cells].filter(item=>item.cellIndex>=left&&item.cellIndex<=right))};
 type TableZone={kind:"table"|"column"|"row";table:HTMLTableElement;index:number};
 const tableZoneAt=(x:number,y:number):TableZone|null=>{for(const table of editor.current?.querySelectorAll<HTMLTableElement>("table")??[]){const box=table.getBoundingClientRect();if(!box.width)continue;
   if(x>=box.left-22&&x<=box.left-2&&y>=box.top-22&&y<=box.top-2)return{kind:"table",table,index:0};
   const first=table.rows[0];if(first&&y>=box.top-9&&y<=box.top+3&&x>=box.left+2&&x<=box.right-2){const cell=[...first.cells].find(item=>x<item.getBoundingClientRect().right);if(cell)return{kind:"column",table,index:cell.cellIndex}}
   if(x>=box.left-16&&x<=box.left+3&&y>=box.top+3&&y<=box.bottom){const row=[...table.rows].find(item=>y<item.getBoundingClientRect().bottom);if(row)return{kind:"row",table,index:row.rowIndex}}}return null};
 const selectZone=(zone:TableZone)=>{const rows=[...zone.table.rows];if(zone.kind==="table")selectCells(rows.flatMap(row=>[...row.cells]),"Table");else if(zone.kind==="column")selectCells(rows.map(row=>row.cells[zone.index]).filter((item):item is HTMLTableCellElement=>Boolean(item)),"Column");else selectCells([...(rows[zone.index]?.cells??[])],"Row")};
 const endCellDrag=()=>{cellDrag.current?.stop();cellDrag.current=null;editor.current?.classList.remove("word-cell-dragging")};
 // Returns true when the click was a table selection (the caller then does nothing else).
 const startCellDrag=(event:MouseEvent<HTMLDivElement>)=>{endCellDrag();if(event.button!==0||event.shiftKey||tableMode!=="off"||submitted)return false;
  const zone=tableZoneAt(event.clientX,event.clientY);if(zone){event.preventDefault();selectZone(zone);return true}
  const anchor=(event.target as Element).closest?.("td,th")as HTMLTableCellElement|null;const table=anchor?.closest("table")as HTMLTableElement|null;if(!anchor||!table||!editor.current?.contains(table))return false;
  // As in Word, holding the mouse past the top or bottom of the document area scrolls it, so a long
  // column can be dragged to its last row.
  let scroller:HTMLElement|null=editor.current.parentElement;while(scroller&&scroller.scrollHeight<=scroller.clientHeight+4)scroller=scroller.parentElement;
  let last={x:event.clientX,y:event.clientY};
  const autoScroll=window.setInterval(()=>{if(!scroller)return;const box=scroller.getBoundingClientRect();const step=last.y>box.bottom-12?18:last.y<box.top+12?-18:0;if(!step)return;scroller.scrollTop+=step;pick(last.x,last.y)},60);
  const move=(moved:globalThis.MouseEvent)=>{if(!(moved.buttons&1)){endCellDrag();return}last={x:moved.clientX,y:moved.clientY};pick(moved.clientX,moved.clientY)};
  const pick=(x:number,y:number)=>{const cell=cellAtPoint(table,x,y);if(!cell)return;
   if(cell===anchor){if(cellSelection.current.length){setCellSelection([]);setMessage("")}editor.current?.classList.remove("word-cell-dragging");return}
   const cells=cellRectangle(table,anchor,cell);editor.current?.classList.add("word-cell-dragging");
   if(cells.length===cellSelection.current.length&&cells.every((item,index)=>item===cellSelection.current[index])){const selection=getSelection();if(selection&&!selection.isCollapsed)selection.collapseToStart();return}
   selectCells(cells,cells.length===table.rows.length&&cells.every(item=>item.cellIndex===cells[0].cellIndex)?"Column":"Cells")};
  const up=()=>endCellDrag();
  document.addEventListener("mousemove",move,true);document.addEventListener("mouseup",up,true);
  cellDrag.current={table,anchor,stop:()=>{window.clearInterval(autoScroll);document.removeEventListener("mousemove",move,true);document.removeEventListener("mouseup",up,true)}};return false};
 // Word's selection pointers near a table (column arrow above, row arrow at the left, move handle).
 const hoverTableZones=(event:MouseEvent<HTMLDivElement>)=>{if(event.buttons||!editor.current)return;const zone=tableZoneAt(event.clientX,event.clientY);const cursor=zone?.kind==="column"?"s-resize":zone?.kind==="row"?"e-resize":zone?.kind==="table"?"move":"";if(editor.current.style.cursor!==cursor)editor.current.style.cursor=cursor;
  const frame=editor.current.parentElement;if(!frame)return;let handle=frame.querySelector<HTMLDivElement>(":scope > .word-table-handle");const table=((event.target as Element).closest?.("table")as HTMLTableElement|null)??zone?.table??null;
  if(!table){if(handle)handle.hidden=true;return}
  if(!handle){const created=document.createElement("div");created.className="word-table-handle";created.title="Select the whole table";created.textContent="✥";created.addEventListener("mousedown",down=>{down.preventDefault();const target=(created as HTMLDivElement&{table?:HTMLTableElement}).table;if(target)selectZone({kind:"table",table:target,index:0})});frame.appendChild(created);handle=created}
  const origin=frame.getBoundingClientRect(),box=table.getBoundingClientRect();(handle as HTMLDivElement&{table?:HTMLTableElement}).table=table;handle.hidden=false;handle.style.left=`${box.left-origin.left-18}px`;handle.style.top=`${box.top-origin.top-18}px`};
 // Runs a formatting action once per selected cell (or once, normally).
 const withCells=(apply:()=>void)=>{const cells=cellSelection.current.filter(cell=>cell.isConnected);
  if(!cells.length&&findSelection.current?.length&&editor.current){const spans=findSelection.current;for(let i=spans.length-1;i>=0;i--){const range=rangeForMatch(buildDocumentText(editor.current).segments,spans[i].index,spans[i].length);if(!range)continue;savedRange.current=range.cloneRange();const selection=getSelection();selection?.removeAllRanges();selection?.addRange(range);apply()}const ranges=findSelectionRanges();paintHighlight("word-find-selected",ranges);if(ranges[0]){savedRange.current=ranges[0].cloneRange();const selection=getSelection();selection?.removeAllRanges();selection?.addRange(ranges[0].cloneRange())}return}
  if(!cells.length){apply();return}for(const cell of cells){const range=document.createRange();range.selectNodeContents(cell);savedRange.current=range;const selection=getSelection();selection?.removeAllRanges();selection?.addRange(range);apply()}const range=document.createRange();range.selectNodeContents(cells[0]);savedRange.current=range};
 const withCellsRef=useRef(withCells);useEffect(()=>{withCellsRef.current=withCells});
 const CELL_FORMAT_COMMANDS=new Set(["increaseFontSize","decreaseFontSize","bold","italic","underline","strikeThrough","doubleStrikeThrough","superscript","subscript","clearCharacterFormatting","clearSelectionFormatting","alignLeft","alignCenter","alignRight","justify"]);
 // Align buttons run once (not once per selected cell): allowed() aligns the selected cells itself (see there).
 const ALIGN_COMMANDS=new Set(["alignLeft","alignCenter","alignRight","justify"]);
 const runCommand=(id:string)=>ALIGN_COMMANDS.has(id)?run(id):CELL_FORMAT_COMMANDS.has(id)?withCells(()=>run(id)):run(id);
 const alignCells=(vertical:"top"|"middle"|"bottom",horizontal:"left"|"center"|"right")=>{let cells=cellSelection.current.filter(cell=>cell.isConnected);if(!cells.length){restoreSelection();const selection=getSelection();const range=selection?.rangeCount?selection.getRangeAt(0):null;const root=range?(range.commonAncestorContainer.nodeType===1?range.commonAncestorContainer as Element:range.commonAncestorContainer.parentElement):null;const inRange=range&&root?[...(root.closest("table")??root).querySelectorAll("td,th")].filter(cell=>range.intersectsNode(cell))as HTMLTableCellElement[]:[];const here=cursorCell();cells=inRange.length?inRange:here?[here]:[]}if(!cells.length){setMessage("Place the cursor inside a table first.");return}for(const cell of cells){cell.style.verticalAlign=vertical;cell.style.textAlign=horizontal;for(const inner of cell.querySelectorAll<HTMLElement>("[style]"))inner.style.textAlign=""}changed()};
 const tableActionAtCursor=(action:string)=>{restoreSelection();const anchor=getSelection()?.anchorNode?.parentElement;const table=anchor?.closest("table")as HTMLTableElement|null;if(!table){setMessage("Place the cursor inside a table first.");return}const cell=anchor?.closest("td,th")as HTMLTableCellElement|null;const row=cell?.closest("tr")as HTMLTableRowElement|null;applyTableAction(table,row?row.rowIndex:table.rows.length-1,cell?cell.cellIndex:(table.rows[0]?.cells.length??1)-1,action)};
 const insertTableWithSize=(rows:number,cols:number,layout:string="fixed",afterBlock?:Element|null,columnWidthCm?:number|null)=>{const row=`<tr>${Array.from({length:cols},()=>'<td class="border p-2"><br></td>').join("")}</tr>`;const style=layout==="fixed"?"table-layout:fixed":"table-layout:auto";const width=layout==="fixed"?"":"width:100%;";const columns=layout==="fixed"&&columnWidthCm?`<colgroup>${Array.from({length:cols},()=>`<col style="width:${Math.round(columnWidthCm*100)/100}cm">`).join("")}</colgroup>`:"";const html=`<table data-block-type="table" data-table-layout="${layout}" class="my-3 border-collapse" style="${style};${width}">${columns}<tbody>${Array.from({length:rows},()=>row).join("")}</tbody></table>`;
  // A table is never put inside a table cell (nested tables can't be saved):
  // with the cursor in a table, or a block given (Draw Table on the page), the new
  // table goes right after that table/block, as its own block.
  restoreSelection();const anchor=getSelection()?.anchorNode;const inCell=(anchor instanceof Element?anchor:anchor?.parentElement)?.closest("td,th");let host:Element|null=afterBlock??(inCell?inCell.closest("table"):null);
  // The cursor on an empty line of the page (the one after a table, say): as in Word the table takes that line's place,
  // just before it. The browser's insert command put it before the previous table instead.
  let emptyLine:Element|null=null;
  if(!host&&editor.current){let line=(anchor instanceof Element?anchor:anchor?.parentElement)??null;while(line&&line.parentElement!==editor.current)line=line.parentElement;if(line&&line.tagName==="P"&&!(line.textContent??"").trim()&&!line.querySelector("img,[data-field]"))emptyLine=line}
  if(emptyLine&&editor.current){const template=document.createElement("template");template.innerHTML=html;const table=template.content.firstElementChild as HTMLTableElement;emptyLine.before(table);const range=document.createRange();range.selectNodeContents(table.rows[0].cells[0]);range.collapse(true);savedRange.current=range;changed();setDialog(null);return}
  if(host&&editor.current){while(host&&host.parentElement!==editor.current)host=host.parentElement;const template=document.createElement("template");template.innerHTML=html;const table=template.content.firstElementChild as HTMLTableElement;if(host)host.after(table);else editor.current.append(table);const range=document.createRange();range.selectNodeContents(table.rows[0].cells[0]);range.collapse(true);savedRange.current=range;changed()}else insertSafe(html);setDialog(null)};
 // ---- Word 2013 PAGE LAYOUT tab (Page Setup, Paragraph, Arrange) ----
 const LAST_CUSTOM_KEY="word-last-custom-margins";
 const lastCustomMargins=():MarginsCm|null=>{try{const raw=localStorage.getItem(LAST_CUSTOM_KEY);return raw?parsePadding(raw):null}catch{return null}};
 const rememberCustom=(margins:MarginsCm)=>{if(MARGIN_PRESETS.some(preset=>(["top","bottom","left","right"]as const).every(key=>Math.abs(preset.margins[key]-margins[key])<0.006)))return;try{localStorage.setItem(LAST_CUSTOM_KEY,paddingText(margins))}catch{}};
 const pageOrientation=()=>{const parts=ratioParts(editor.current?.style.aspectRatio??"");return parts&&parts[0]>parts[1]?"landscape":"portrait"};
 const pageSetupValues=():PageSetupValues=>{const page=editor.current;const m=currentMargins();
  // A landscape page's width is the paper's long side (paperForPage): read as a portrait width, an A4 landscape page
  // was A3 and OK turned it into A3 landscape.
  const landscape=pageOrientation()==="landscape";const parts=ratioParts(page?.style.aspectRatio??"");const paper=paperForPage(Number.parseFloat(page?.style.maxWidth??"")||null,landscape,parts?parts[0]/parts[1]:null);const widthCm=(Number.parseFloat(page?.style.maxWidth??"")||794)*2.54/96;return{...DEFAULT_PAGE_SETUP,...m,gutter:Number(page?.dataset.gutter??0)/10,gutterPosition:page?.dataset.gutterPosition==="top"?"top":"left",orientation:pageOrientation(),multiplePages:page?.dataset.mirrorMargins==="true"?"mirror":"normal",paper:paper?.id??(page?.style.maxWidth?"custom":"a4"),width:paper?.width??Math.round((landscape?widthCm/1.414:widthCm)*100)/100,height:paper?.height??Math.round((landscape?widthCm:widthCm*1.414)*100)/100,lineNumbers:Boolean(page?.querySelector(".editor-line-numbers"))}};
 const pageBlocks=()=>[...(editor.current?.querySelectorAll<HTMLElement>(":scope > p, :scope > ul > li, :scope > ol > li")??[])];
 // Page Border > Apply to "This section...": the section the cursor is in when the dialog opens (1 = before the first section break).
 const borderSection=useRef(1);
 const sectionOfBlock=(block:Element|null|undefined)=>{if(!editor.current||!block)return 1;let section=1;for(const hr of editor.current.querySelectorAll("hr[data-block-type=\"section-break\"]"))if(hr.compareDocumentPosition(block)&Node.DOCUMENT_POSITION_FOLLOWING)section++;return section};
 const pageBorderValues=():BordersShadingValues=>{borderSection.current=sectionOfBlock(currentBlock());const saved=editor.current?pageBorderText(editor.current)??"":"";const parsedBorder=parsePageBorder(saved);const page=parsedBorder?.css??"";const savedSides=parsedBorder?.sides??null;const match=/^(\d+(?:\.\d+)?)px (solid|double|dotted|dashed|wave|doubleWave) (?:#([0-9a-f]{6})|rgb\((\d+), (\d+), (\d+)\))$/i.exec(page);const hex=match?(match[3]??[match[4],match[5],match[6]].map(v=>Number(v).toString(16).padStart(2,"0")).join("")).toUpperCase():"000000";return{setting:"none",edges:{top:false,bottom:false,left:false,right:false,insideH:false,insideV:false,diagonalDown:false,diagonalUp:false},style:"solid",color:"000000",width:0.5,applyTo:"table",fill:null,pattern:"clear",patternColor:null,shadingApplyTo:"cell",pageSetting:match?(savedSides?"custom":parsedBorder?.effect??"box"):"none",pageEdges:match?(savedSides?{top:savedSides.includes("top"),bottom:savedSides.includes("bottom"),left:savedSides.includes("left"),right:savedSides.includes("right")}:{top:true,bottom:true,left:true,right:true}):{top:false,bottom:false,left:false,right:false},pageStyle:(match?.[2]as BordersShadingValues["pageStyle"])??"solid",pageColor:hex,pageWidth:match?Math.min(...BORDER_WIDTHS.filter(width=>Math.round(width*4/3)>=Number(match[1])),6):0.5,pageOptions:parsedBorder?.options??defaultBorderOptions("page"),pageApplyTo:!parsedBorder||parsedBorder.apply.section===null?"document":parsedBorder.apply.part==="first"?"sectionFirst":parsedBorder.apply.part==="rest"?"sectionRest":"section"}};
 const applyPageBorder=(values:BordersShadingValues)=>{const px=Math.max(values.pageStyle==="double"?3:1,Math.round(values.pageWidth*4/3));const css=values.pageSetting==="none"?"":`${px}px ${values.pageStyle} #${values.pageColor}`;const edges=values.pageEdges??{top:true,bottom:true,left:true,right:true};const sides=(["top","right","bottom","left"]as const).filter(side=>edges[side]);if(!editor.current)return;const before=pageBorderText(editor.current);const applyTo=values.pageApplyTo??"document";const apply={section:applyTo==="document"?null:borderSection.current,part:applyTo==="sectionFirst"?"first" as const:applyTo==="sectionRest"?"rest" as const:"all" as const};setPageBorder(editor.current,css&&sides.length?formatPageBorder(css,sides,values.pageOptions,apply,values.pageSetting==="shadow"||values.pageSetting==="3d"?values.pageSetting:null):"");if(pageBorderText(editor.current)!==before)changed()};
 // Home > Borders > Borders and Shading... for paragraphs (in a table it is the table's dialog).
 const paragraphFromText=(block:HTMLElement|undefined)=>{const parts=(block?.style.padding??"").split(/\s+/).map(part=>/^(\d+(?:\.\d+)?)pt$/.exec(part)?.[1]).filter(Boolean).map(Number);if(!parts.length)return{top:1,bottom:1,left:4,right:4};const[top,right=top,bottom=top,left=right]=parts;return{top,right,bottom,left}};
 const paragraphBorderValues=():BordersShadingValues=>{const base=pageBorderValues();const block=selectedBlocks()[0];const style=block?getComputedStyle(block):null;const sides={top:Boolean(style&&style.borderTopStyle!=="none"&&Number.parseFloat(style.borderTopWidth)>0),bottom:Boolean(style&&style.borderBottomStyle!=="none"&&Number.parseFloat(style.borderBottomWidth)>0),left:Boolean(style&&style.borderLeftStyle!=="none"&&Number.parseFloat(style.borderLeftWidth)>0),right:Boolean(style&&style.borderRightStyle!=="none"&&Number.parseFloat(style.borderRightWidth)>0)};const any=sides.top||sides.bottom||sides.left||sides.right;const all=sides.top&&sides.bottom&&sides.left&&sides.right;return{...base,fromText:paragraphFromText(block),applyTo:"paragraph",shadingApplyTo:"paragraph",fill:block&&block.style.backgroundColor?approvedColor(block.style.backgroundColor)??null:null,...savedHatch(block),setting:!any?"none":all?(block&&PARAGRAPH_SHADOW.test(block.dataset.borderKind??"")?"shadow":"box"):"custom",edges:{...sides,insideH:false,insideV:false,diagonalDown:false,diagonalUp:false},...lastLineValues(),...savedTextBorder()}};
 // A paragraph with a Dk / Lt line pattern reopens the dialog on that pattern, its colour and the fill under it.
 const savedHatch=(block:HTMLElement|undefined):Partial<BordersShadingValues>=>{const [id,color,fill]=(block?.dataset.shadingPattern??"").split(":");return isHatchPattern(id)&&color&&fill?{pattern:id,patternColor:color==="000000"?null:color,fill:fill==="none"?null:fill}:{}};
 // A selection inside bordered text reopens the dialog on Apply to: Text with that border's line.
 const savedTextBorder=():Partial<BordersShadingValues>=>{const range=editorRange();const at=range?.startContainer;const value=textBorderOf(at?(at.nodeType===1?at as Element:at.parentElement):null);if(!value)return{};const [style,px,color,shadow]=value.split(":");return{applyTo:"text",setting:shadow?"shadow":"box",style:style as BordersShadingValues["style"],color,width:Math.min(...BORDER_WIDTHS.filter(width=>Math.round(width*4/3)>=Number(px)),6),edges:{top:true,bottom:true,left:true,right:true,insideH:false,insideV:false,diagonalDown:false,diagonalUp:false}}};
 // The dialog opens on the line last chosen, as Word does (the default line before that).
 const lastLineValues=()=>{const match=/^(d+)px (solid|double|dotted|dashed|wave|doubleWave) #([0-9a-f]{6})$/i.exec(lastBorderLine.current??"");return match?{style:match[2] as BordersShadingValues["style"],color:match[3].toUpperCase(),width:Math.min(...BORDER_WIDTHS.filter(width=>Math.round(width*4/3)>=Number(match[1])),6)}:{style:"solid" as BordersShadingValues["style"],color:"0E7490",width:0.75}};
 // Word's Borders button applies the line last chosen in Borders and Shading (style, colour, width).
 const lastBorderLine=useRef<string|null>(null);
 const applyParagraphBorders=(values:BordersShadingValues)=>{const blocks=selectedBlocks();const px=Math.max(values.style==="double"?3:1,Math.round(values.width*4/3));const css=`${px}px ${values.style} #${values.color}`;
  if(values.setting!=="none")lastBorderLine.current=css;else if(values.pageSetting!=="none")lastBorderLine.current=`${Math.max(values.pageStyle==="double"?3:1,Math.round(values.pageWidth*4/3))}px ${values.pageStyle} #${values.pageColor}`;
  // Borders > Apply to: Text draws the box round the selected characters only, as Word does (saved as the runs'
  // textBorder; lib/word-text-border.ts). Before 15 Dec 2026 it bordered the whole paragraph.
  if(values.applyTo==="text")borderText(blocks,values.setting==="none"?null:textBorderValue(values.style,px,values.color,values.setting==="shadow"));
  else blocks.forEach((block,index)=>{applyBorderStyle(block,"none");delete block.dataset.borderKind;block.style.padding="";if(values.setting==="none")return;/* Options > From text: kept only when it is not Word's 1/1/4/4 (13 Dec 2026) */const gap=values.fromText;if(gap&&!(gap.top===1&&gap.bottom===1&&gap.left===4&&gap.right===4))block.style.padding=`${gap.top}pt ${gap.right}pt ${gap.bottom}pt ${gap.left}pt`;const chosen=BORDER_SIDES.filter(side=>values.edges[side]||(side==="top"&&values.edges.insideH&&index>0));/* some sides keep their colour and width when saved (they used to be saved as the side names only) */setBlockBorderSides(block,chosen,css);if(values.setting==="shadow"&&chosen.length===4){const kind=`${css} effect:shadow`;applyBorderStyle(block,kind);block.dataset.borderKind=kind}});
  // Shading > Patterns (e.g. Style 20%, Color Gold) is mixed over the fill, as Word 2013 shows it; before 13 Dec 2026
  // a paragraph kept only the Fill and the pattern was lost.
  const patterned=Boolean(values.pattern&&values.pattern!=="clear");const shade=patterned?shadingResultColor(values):values.fill;
  // Dk / Lt line patterns (14 Dec 2026): the lines are drawn over the fill and saved as attrs.shadingPattern; the
  // paragraph colour keeps the pattern's average shade (lib/word-shading-patterns.ts).
  const hatch=isHatchPattern(values.pattern)?`${values.pattern}:${values.patternColor??"000000"}:${values.fill??"none"}`:null;
  // Shading > Apply to: Text shades only the characters (saved as the runs' highlight colour), as Word does; with
  // no text selected it shades the text of the paragraph(s) at the cursor. Before 14 Dec 2026 it shaded the paragraph.
  if(values.shadingApplyTo==="text"){applyPageBorder(values);setDialog(null);shadeText(blocks,shade);return}
  if(values.fill!==undefined||patterned)for(const block of blocks){block.style.backgroundColor=shade?`#${shade}`:"";setBlockShadingPattern(block,hatch)}
  applyPageBorder(values);setDialog(null);changed()};
 const textRange=(blocks:HTMLElement[])=>{let range=editorRange();if(!range||range.collapsed){if(!blocks.length)return null;range=document.createRange();range.setStart(blocks[0],0);range.setEnd(blocks[blocks.length-1],blocks[blocks.length-1].childNodes.length)}return range};
 const shadeText=(blocks:HTMLElement[],shade:string|null)=>{const range=textRange(blocks);if(!range)return;
  const selection=getSelection();selection?.removeAllRanges();selection?.addRange(range);savedRange.current=range.cloneRange();applyRunStyles({backgroundColor:shade?`#${shade}`:"transparent"})};
 // With no text selected the text of the paragraph(s) at the cursor is boxed, as in Word.
 const borderText=(blocks:HTMLElement[],value:string|null)=>{const range=textRange(blocks);if(!range)return;const wrapped=wrapEditorRange(range,{});if(!wrapped)return;
  for(const span of wrapped.spans){clearTextBorder(span);if(value)setTextBorder(span,value)}
  const spans=wrapped.spans.filter(span=>span.isConnected);if(spans.length){const again=document.createRange();again.setStart(spans[0],0);again.setEnd(spans[spans.length-1],spans[spans.length-1].childNodes.length);const kept=getSelection();kept?.removeAllRanges();kept?.addRange(again);savedRange.current=again.cloneRange()}};
 const openPageSetup=(tab:"margins"|"paper"|"layout")=>{if(submitted)return;setDialog({kind:"pageSetup",tab,values:pageSetupValues(),borders:pageBorderValues()})};
 const applyPageSetup=(values:PageSetupValues)=>{setDialog(null);const page=editor.current;if(!page)return;
  const margins={top:values.top,bottom:values.bottom,left:values.left,right:values.right};
  setPageMargins(margins,{cm:values.gutter,position:values.multiplePages==="mirror"?"left":values.gutterPosition});rememberCustom(margins);
  if(values.multiplePages==="mirror")page.dataset.mirrorMargins="true";else delete page.dataset.mirrorMargins;
  const preset=PAPER_SIZES.find(size=>size.id===values.paper);
  if(preset){const landscape=values.orientation==="landscape";const width=landscape?Math.round(preset.height*96/2.54):PAPER_WIDTH_PX[preset.id];if(page.style.maxWidth!==`${width}px`)pageStyle("maxWidth",`${width}px`);const ratio=paperRatio(preset.id,landscape)!;if(page.style.aspectRatio.replace(/\s/g,"")!==ratio.replace(/\s/g,""))pageStyle("aspectRatio",ratio)}
  else{const w=values.orientation==="landscape"?values.height:values.width,h=values.orientation==="landscape"?values.width:values.height;pageStyle("maxWidth",`${Math.round(w*96/2.54)}px`);pageStyle("aspectRatio",`${Math.round(w*100)/100} / ${Math.round(h*100)/100}`)}
  const numbered=Boolean(page.querySelector(".editor-line-numbers"));if(values.lineNumbers!==numbered){for(const block of pageBlocks())block.classList.toggle("editor-line-numbers",values.lineNumbers);changed()}
  noteOperation("margins")};
 const noteOperation=(id:string)=>{if(editor.current){const used=new Set((editor.current.dataset.operations??"").split(",").filter(Boolean));used.add(id);editor.current.dataset.operations=[...used].slice(0,256).join(",")}};
 const currentBlock=()=>selectedBlocks()[0]??null;
 const ptOf=(value:string)=>{const number=Number.parseFloat(value);return Number.isFinite(number)?(value.endsWith("px")?number*0.75:number):0};
 const pageLayoutState=():PageLayoutState=>{const block=currentBlock();const style=block?getComputedStyle(block):null;const can=(id:string)=>isWordCommandEnabled(capabilities,id);return{margins:parsePadding(editor.current?.dataset.margins||editor.current?.style.padding),lastCustom:lastCustomMargins(),orientation:pageOrientation(),paper:paperFromWidth(Number.parseFloat(editor.current?.style.maxWidth??"")||null)?.id??(editor.current?.style.maxWidth?null:"a4"),columns:Number(editor.current?.style.columnCount)||1,indentLeft:style?Math.round(ptOf(style.marginLeft)*2.54/72*100)/100:0,indentRight:style?Math.round(ptOf(style.marginRight)*2.54/72*100)/100:0,spaceBefore:style?Math.round(ptOf(block?.dataset.pagePush?block.style.marginTop||"0pt":style.marginTop)*10)/10:0,spaceAfter:style?Math.round(ptOf(style.marginBottom)*10)/10:0,enabled:{margins:can("margins"),orientation:can("orientation"),pageSize:can("pageSize"),columns:can("columns"),breaks:can("sectionBreak"),lineNumbers:can("lineNumbers"),paragraph:can("paragraphDialog")}}};
 const onPageLayout=(action:PageLayoutAction,value="")=>{if(submitted)return;setTimeout(()=>setPageRev(rev=>rev+1),0);
  const gate:Record<PageLayoutAction,string>={margins:"margins",marginsLast:"margins",pageSetup:"margins",orientation:"orientation",pageSize:"pageSize",columns:"columns",breaks:"sectionBreak",lineNumbers:"lineNumbers",hyphenation:"lineNumbers",indentLeft:"paragraphDialog",indentRight:"paragraphDialog",spaceBefore:"paragraphDialog",spaceAfter:"paragraphDialog",paragraphDialog:"paragraphDialog"};
  if(!isWordCommandEnabled(capabilities,gate[action]))return;
  if(action==="margins"){const preset=MARGIN_PRESETS.find(item=>item.id===value);if(preset){setPageMargins(preset.margins);noteOperation("margins")}return}
  if(action==="marginsLast"){const last=lastCustomMargins();if(last){setPageMargins(last);noteOperation("margins")}return}
  if(action==="pageSetup"){openPageSetup(value==="paper"?"paper":value==="layout"?"layout":"margins");return}
  if(action==="orientation"){onValueCommand("orientation",value);return}
  if(action==="pageSize"){onValueCommand("pageSize",value);return}
  if(action==="columns"){if(value==="more")onValueCommand("columnsAction","custom");else onValueCommand("columns",value);return}
  if(action==="breaks"){if(value==="page")run("pageBreak");else if(value==="nextPage")run("sectionBreak");else if(value==="textWrapping"){restoreSelection();document.execCommand("insertLineBreak");changed()}return}
  if(action==="lineNumbers"){const blocks=value==="suppress"?selectedBlocks():pageBlocks();for(const block of blocks)block.classList.toggle("editor-line-numbers",value==="continuous");if(blocks.length){noteOperation("lineNumbers");changed()}return}
  // Recorded as "lineNumbers": the editor setting that shows the Hyphenation button. No setting is called "hyphenation",
  // so the server refused every save and the submit once it was used (Hindi Word Test 7 Q13, 25 Nov 2026).
  if(action==="hyphenation"){for(const block of pageBlocks())block.style.hyphens=value==="auto"?"auto":"";noteOperation("lineNumbers");changed();return}
  if(action==="paragraphDialog"){run("paragraphDialog");return}
  const blocks=selectedBlocks();if(!blocks.length){setMessage("Place the cursor in a paragraph first.");return}
  const number=Number(value);if(!Number.isFinite(number))return;
  for(const block of blocks){if(action==="indentLeft")block.style.marginLeft=`${number}cm`;if(action==="indentRight")block.style.marginRight=`${number}cm`;if(action==="spaceBefore")block.style.marginTop=`${number}pt`;if(action==="spaceAfter")block.style.marginBottom=`${number}pt`}
  noteOperation("paragraphDialog");changed()};
 // ---- Word 2013 TABLE TOOLS (Design + Layout tabs) ----
 // The cell the cursor is in, and the cells a command applies to: the Select-ed
 // cells, else every cell the selection touches, else the cursor's cell.
 const tableCell=()=>{const cell=activeCellRef.current;return cell?.isConnected?cell:cursorCell()};
 const tableCells=():HTMLTableCellElement[]=>{const chosen=cellSelection.current.filter(cell=>cell.isConnected);if(chosen.length)return chosen;const cell=tableCell();const table=cell?.closest("table");const selection=getSelection();const range=selection?.rangeCount?selection.getRangeAt(0):savedRange.current;if(table&&range&&!range.collapsed){
  // Like Word, a drag from one cell to another selects the RECTANGLE between
  // them -- a browser selection runs in reading order, so it would also take
  // the rest of the first row and the start of the last one.
  const at=(node:Node)=>(node instanceof Element?node:node.parentElement)?.closest("td,th")as HTMLTableCellElement|null;
  const first=at(range.startContainer),last=at(range.endContainer);
  if(first&&last&&first!==last&&first.closest("table")===table&&last.closest("table")===table){const grid=tableGrid(table as HTMLTableElement);const rect=selectionRect(grid,[first,last]);if(rect){const inside=new Set<HTMLTableCellElement>();for(let r=rect.r1;r<=rect.r2;r++)for(let c=rect.c1;c<=rect.c2;c++){const slot=grid.at[r][c];if(slot)inside.add(slot.cell)}return[...inside]}}
  const cells=[...table.querySelectorAll("td,th")].filter(item=>range.intersectsNode(item))as HTMLTableCellElement[];if(cells.length)return cells}return cell?[cell]:[]};
 const tableDone=(table?:HTMLTableElement|null)=>{if(table?.isConnected)normalizeTable(table);setTableRev(value=>value+1);changed()};
 const withTable=(apply:(table:HTMLTableElement,cell:HTMLTableCellElement)=>void)=>{const cell=tableCell();const table=cell?.closest("table")as HTMLTableElement|null;if(!cell||!table){setMessage("Place the cursor inside a table first.");return}apply(table,cell)};
 const CM=2.54/96,r2=(value:number)=>Math.round(value*100)/100;
 const measuredRow=(table:HTMLTableElement,r:number)=>r2((table.rows[r]?.getBoundingClientRect().height??0)*CM)||0.6;
 const measuredCol=(table:HTMLTableElement,c:number)=>{const slot=tableGrid(table).at.map(row=>row[c]).find(item=>item&&item.colSpan===1);return r2((slot?.cell.getBoundingClientRect().width??0)*CM)||2.5};
 const tableWidthCm=(table:HTMLTableElement)=>r2(table.getBoundingClientRect().width*CM)||16;
 const tableOptionsValues=(table:HTMLTableElement):TableOptionsValues=>{const spacing=cellSpacing(table);return{...tableCellMargins(table),spacingOn:spacing!==null,spacing:spacing??0,autoResize:table.dataset.tableLayout!=="fixed"}};
 const cellOptionsValues=(table:HTMLTableElement,cell:HTMLTableCellElement):CellOptionsValues=>{const own=cellOptions(cell);return{sameAsTable:own.margins===null,margins:own.margins??tableCellMargins(table),wrapText:own.wrapText,fitText:own.fitText}};
 const bordersValues=(cell:HTMLTableCellElement,cells:HTMLTableCellElement[]):BordersShadingValues=>{const page=editor.current?.style.border??"";const pageMatch=/^(\d+(?:\.\d+)?)px (solid|double|dotted|dashed) #([0-9a-f]{6})$/i.exec(page.replace(/rgb\((\d+), (\d+), (\d+)\)/,(_,r,g,b)=>"#"+[r,g,b].map(v=>Number(v).toString(16).padStart(2,"0")).join("")));return{setting:"all",edges:bordersPreset("all"),style:tablePen.style==="none"?"solid":tablePen.style,color:tablePen.color,width:tablePen.width,applyTo:cells.length>1?"cell":"table",fill:cell.dataset.shading??null,pattern:"clear",patternColor:null,shadingApplyTo:"cell",pageSetting:pageMatch?"box":"none",pageStyle:(pageMatch?.[2]as BordersShadingValues["pageStyle"])??"solid",pageColor:pageMatch?.[3]?.toUpperCase()??"000000",pageWidth:pageMatch?Math.min(...BORDER_WIDTHS.filter(width=>Math.round(width*4/3)>=Number(pageMatch[1])),6):0.5}};
 const tablePropertiesValues=(table:HTMLTableElement,cell:HTMLTableCellElement):TablePropertiesValues=>{const grid=tableGrid(table),slot=slotOf(grid,cell);const heights=rowHeights(table),widths=columnWidths(table),width=tableWidth(table);return{widthOn:Boolean(width),width:width?.width??tableWidthCm(table),widthUnit:width?.unit??"cm",tableAlign:(table.dataset.tableAlign as "center"|"right")??"left",indent:tableIndent(table),wrap:table.dataset.tableWrap==="around"?"around":"none",rows:[...table.rows].map((tr,r)=>({heightOn:heights[r]!=null,height:heights[r]??measuredRow(table,r),rule:tr.dataset.heightRule==="exactly"?"exactly":"atLeast",canSplit:tr.dataset.cantSplit!=="true"})),rowIndex:slot?.row??0,repeatHeader:table.dataset.repeatHeader==="true",columns:Array.from({length:grid.cols},(_,c)=>({widthOn:widths[c]!=null,width:widths[c]??measuredCol(table,c),unit:"cm" as const})),columnIndex:slot?.col??0,cellWidthOn:slot?widths[slot.col]!=null:false,cellWidth:slot?widths[slot.col]??measuredCol(table,slot.col):2.5,cellUnit:"cm",cellVAlign:(cell.style.verticalAlign as "top"|"middle"|"bottom")||"top",title:table.dataset.altTitle??"",description:table.dataset.altDescription??""}};
 const openTableProperties=(table:HTMLTableElement,cell:HTMLTableCellElement,cells:HTMLTableCellElement[],tab?:"table"|"row"|"column"|"cell"|"alt")=>{dialogTableCtx.current={table,cell,cells};setDialog({kind:"tableProperties",tab,values:tablePropertiesValues(table,cell),options:tableOptionsValues(table),cellOptions:cellOptionsValues(table,cell),borders:bordersValues(cell,cells)})};
 const tableToolsState=():TableToolsState=>{const cell=tableCell();const table=cell?.closest("table")as HTMLTableElement|null;const options=Object.fromEntries(TABLE_STYLE_OPTION_KEYS.map(key=>[key,table?.dataset[key]!==undefined?table.dataset[key]==="true":DEFAULT_STYLE_OPTIONS[key]]))as Record<TableStyleOptionKey,boolean>;const grid=table?tableGrid(table):null;const slot=grid&&cell?slotOf(grid,cell):null;return{tableStyle:table?.dataset.tableStyle??null,styleOptions:options,pen:tablePen,gridlines:showGridlines,mode:tableMode,repeatHeader:table?.dataset.repeatHeader==="true",rowHeight:table&&slot?rowHeights(table)[slot.row]??measuredRow(table,slot.row):null,colWidth:table&&slot?columnWidths(table)[slot.col]??measuredCol(table,slot.col):null,canMerge:tableCells().length>1,cellAlign:cell?`${cell.style.verticalAlign||"top"}:${["center","right"].includes(cell.style.textAlign)?cell.style.textAlign:"left"}`:undefined,lastShading,lastBorder}};
 const onTableTool=(action:TableToolsAction,value="")=>{
  if(submitted)return;
  const used=new Set((editor.current?.dataset.operations??"").split(",").filter(Boolean));used.add("insertTable");if(editor.current)editor.current.dataset.operations=[...used].slice(0,256).join(",");
  if(action==="gridlines"){setShowGridlines(on=>!on);return}
  if(action==="draw"||action==="erase"||action==="borderPainter"){const mode=action==="borderPainter"?"paint":action;setTableMode(current=>current===mode?"off":mode);setMessage(mode==="draw"?"Draw Table: drag across a cell to split it into rows, down a cell to split it into columns, or drag on the page for a new table. Press Esc to stop.":mode==="erase"?"Eraser: click near the line between two cells to remove it. Press Esc to stop.":"Border Painter: click near a cell's edge to apply the current border. Press Esc to stop.");return}
  if(action==="penStyle"){setTablePen(pen=>({...pen,style:value as Pen["style"]}));return}
  if(action==="penWidth"){setTablePen(pen=>({...pen,width:Number(value)||0.5}));return}
  if(action==="penColor"){setTablePen(pen=>({...pen,color:value||"000000",style:pen.style==="none"?"solid":pen.style}));return}
  if(action==="borderSampler"){setTableMode(current=>current==="sample"?"off":"sample");setMessage("Border Sampler: click a cell's edge to pick up its border style, then click edges to paint it. Press Esc to stop.");return}
  if(action==="borderStyle"){const [style,width,color]=value.split("-");setTablePen({style:style==="single"?"solid":style as Pen["style"],width:Number(width),color});setTableMode("paint");setMessage("Border Painter is on: click near a cell's edge to apply this border. Press Esc to stop.");return}
  withTable((table,cell)=>{
   const grid=tableGrid(table),slot=slotOf(grid,cell);if(!slot)return;
   const cells=tableCells();
   const rect=selectionRect(grid,cells)??{r1:slot.row,c1:slot.col,r2:slot.row+slot.rowSpan-1,c2:slot.col+slot.colSpan-1};
   const rowsOf=()=>Array.from({length:rect.r2-rect.r1+1},(_,i)=>rect.r1+i),colsOf=()=>Array.from({length:rect.c2-rect.c1+1},(_,i)=>rect.c1+i);
   switch(action){
    case "styleOption":{const[key,on]=value.split(":");setStyleOption(table,key as TableStyleOptionKey,on==="true");return tableDone(table)}
    case "tableStyle":setTableStyle(table,value||null);return tableDone(table);
    case "shading":for(const item of cells)setShading(item,value||null);setLastShading(value||null);return tableDone(table);
    case "borders":applyBorders(table,cells,value as BorderCommand,tablePen.style==="none"?{...tablePen,style:"solid"}:tablePen);setLastBorder(value as BorderCommand);return tableDone(table);
    case "bordersDialog":dialogTableCtx.current={table,cell,cells};setDialog({kind:"bordersShading",initial:bordersValues(cell,cells)});return;
    case "select":{if(value==="cell"){setCellSelection([cell]);const range=document.createRange();range.selectNodeContents(cell);savedRange.current=range;const selection=getSelection();selection?.removeAllRanges();selection?.addRange(range);setTableRev(v=>v+1);return}selectTablePart(value as "row"|"column"|"table");setTableRev(v=>v+1);return}
    case "properties":openTableProperties(table,cell,cells,value==="cellSize"?"row":undefined);return;
    case "delete":if(value==="table"){table.remove();setInsideTable(false);setCellSelection([]);return tableDone(null)}if(value==="row"){for(const r of rowsOf().reverse())if(table.isConnected)deleteRow(table,r)}else{for(const c of colsOf().reverse())if(table.isConnected)deleteColumn(table,c)}setCellSelection([]);if(!table.isConnected)setInsideTable(false);return tableDone(table);
    case "deleteCellsDialog":dialogTableCtx.current={table,cell,cells};setDialog({kind:"deleteCells"});return;
    case "insert":{const ok=value==="above"?insertRow(table,rect.r1,"above"):value==="below"?insertRow(table,rect.r2,"below"):value==="left"?insertColumn(table,rect.c1,"left"):insertColumn(table,rect.c2,"right");if(!ok)setMessage("A table can have at most 50 rows and 20 columns.");return tableDone(table)}
    case "merge":{const error=mergeCells(table,cells);if(error){setMessage(error);return}setCellSelection([]);return tableDone(table)}
    case "splitCellsDialog":dialogTableCtx.current={table,cell,cells};setDialog({kind:"splitCells",canMerge:cells.length>1});return;
    case "insertCellsDialog":dialogTableCtx.current={table,cell,cells};setDialog({kind:"insertCells"});return;
    case "splitTable":{if(slot.row===0){setMessage("Place the cursor in the row that should start the second table (not the first row).");return}splitTable(table,slot.row);return tableDone(table)}
    case "autofit":autoFit(table,value as "auto"|"window"|"fixed");return tableDone(table);
    case "rowHeight":setRowHeight(table,rowsOf(),Number(value));return tableDone(table);
    case "colWidth":setColumnWidth(table,colsOf(),Number(value));table.setAttribute("data-table-layout","fixed");return tableDone(table);
    case "distributeRows":distributeRows(table);return tableDone(table);
    case "distributeColumns":distributeColumns(table);table.setAttribute("data-table-layout","fixed");return tableDone(table);
    case "align":{const[vertical,horizontal]=value.split(":")as["top"|"middle"|"bottom","left"|"center"|"right"];for(const item of cells){item.style.verticalAlign=vertical;item.style.textAlign=horizontal;for(const inner of item.querySelectorAll<HTMLElement>("[style]"))inner.style.textAlign=""}return tableDone(table)}
    case "textDirection":{const next=cycleTextDirection(cell);for(const item of cells)if(item!==cell)setTextDirection(item,next);return tableDone(table)}
    case "cellMargins":dialogTableCtx.current={table,cell,cells};setDialog({kind:"tableOptions",values:tableOptionsValues(table)});return;
    case "sortDialog":dialogTableCtx.current={table,cell,cells};setDialog({kind:"tableSort",columns:grid.cols,headerNames:grid.at[0].map(item=>(item?.cell.textContent??"").trim()),numericColumns:Array.from({length:grid.cols},(_,c)=>{const values=grid.at.slice(1).map(row=>(row[c]?.cell.textContent??"").replace(/[\s,₹$%]/g,"")).filter(Boolean);return values.length>0&&values.every(v=>/^-?\d+(\.\d+)?$/.test(v))})});return;
    case "repeatHeader":if(table.dataset.repeatHeader==="true")delete table.dataset.repeatHeader;else table.dataset.repeatHeader="true";setMessage(table.dataset.repeatHeader?"Repeat Header Rows is on: the first row repeats at the top of each page the table continues onto.":"Repeat Header Rows is off.");return tableDone(table);
    case "convertToText":dialogTableCtx.current={table,cell,cells};setDialog({kind:"convertToText"});return;
    case "formula":{dialogTableCtx.current={table,cell,cells};const above=slot.row>0&&grid.at.slice(0,slot.row).some(row=>/\d/.test(row[slot.col]?.cell.textContent??""));setDialog({kind:"tableFormula",initial:above?"=SUM(ABOVE)":"=SUM(LEFT)"});return}
   }
  });
 };
 // The answer of a table dialog (opened above with dialogTableCtx).
 const applyTableOptions=(table:HTMLTableElement,values:TableOptionsValues)=>{setCellMargins(table,{top:values.top,bottom:values.bottom,left:values.left,right:values.right});setCellSpacing(table,values.spacingOn?values.spacing:null);const fixed=table.dataset.tableLayout==="fixed";if(values.autoResize&&fixed)autoFit(table,"auto");if(!values.autoResize&&!fixed)autoFit(table,"fixed")};
 const applyCellOptions=(table:HTMLTableElement,cells:HTMLTableCellElement[],values:CellOptionsValues)=>{for(const item of cells)setCellOptions(item,{margins:values.sameAsTable?null:values.margins,wrapText:values.wrapText,fitText:values.fitText})};
 const EDGE_COMMANDS:Record<BorderEdgeKey,BorderCommand>={top:"top",bottom:"bottom",left:"left",right:"right",insideH:"insideH",insideV:"insideV",diagonalDown:"diagonalDown",diagonalUp:"diagonalUp"};
 const applyBordersShading=(table:HTMLTableElement,cells:HTMLTableCellElement[],values:BordersShadingValues)=>{
  const pen:Pen={style:values.style,width:values.width,color:values.color};setTablePen(pen);
  const all=[...table.querySelectorAll("td,th")]as HTMLTableCellElement[];
  const targets=values.applyTo==="table"?all:cells;
  applyBorders(table,targets,"none",pen);
  for(const edge of Object.keys(EDGE_COMMANDS)as BorderEdgeKey[])if(values.edges[edge])applyBorders(table,targets,EDGE_COMMANDS[edge],values.setting==="grid"&&["top","bottom","left","right"].includes(edge)?{...pen,width:Math.max(pen.width,1.5)}:pen);
  const fill=shadingResultColor(values);for(const item of values.shadingApplyTo==="table"?all:cells)setShading(item,fill);
  const pagePx=Math.max(values.pageStyle==="double"?3:1,Math.round(values.pageWidth*4/3));
  applyPageBorder(values)
 };
 // The answer of a table dialog (opened above with dialogTableCtx). keepOpen: a sub-dialog
 // (Table Properties > Options… / Borders and Shading… / Cell Options…) answered over its parent.
 const onTableDialog=(kind:string,result:unknown,keepOpen=false)=>{
  const context=dialogTableCtx.current;
  if(!keepOpen)setDialog(null);
  if(kind==="convertTextToTable"){const{separator,columns,layout}=result as{separator:string;columns:number;layout:string};const paragraphs=convertParagraphs.current.filter(item=>item.isConnected);const table=paragraphsToTable(paragraphs,separator,columns);if(table){autoFit(table,layout as "auto"|"window"|"fixed");if(layout==="window")table.setAttribute("data-table-layout","window");tableDone(table)}return}
  if(!context||!context.table.isConnected)return;
  const{table,cell,cells}=context;
  if(kind==="tableProperties"){const values=result as TablePropertiesValues;const grid=tableGrid(table),slot=slotOf(grid,cell);
   const toCm=(width:number,unit:"cm"|"pct")=>unit==="pct"?r2(tableWidthCm(table)*width/100):width;
   setTableWidth(table,values.widthOn?values.width:null,values.widthUnit);
   setTableAlign(table,values.tableAlign);setTableIndent(table,values.tableAlign==="left"?values.indent:0);setTableAlign(table,values.tableAlign);setTableWrap(table,values.wrap);
   values.rows.forEach((row,r)=>{setRowHeight(table,[r],row.heightOn?row.height:null);setRowHeightRule(table,[r],row.heightOn?row.rule:"atLeast");setRowCanSplit(table,[r],row.canSplit)});
   if(values.repeatHeader)table.dataset.repeatHeader="true";else delete table.dataset.repeatHeader;
   values.columns.forEach((column,c)=>{const current=columnWidths(table)[c]??null;const next=column.widthOn?toCm(column.width,column.unit):null;if(next!==current)setColumnWidth(table,[c],next)});
   if(slot&&values.cellWidthOn){const cols=[...new Set(cells.map(item=>slotOf(grid,item)?.col).filter((c):c is number=>c!==undefined))];setColumnWidth(table,cols.length?cols:[slot.col],toCm(values.cellWidth,values.cellUnit))}
   if(columnWidths(table).every(width=>width===null))table.style.tableLayout="";else table.setAttribute("data-table-layout","fixed");
   for(const item of cells)item.style.verticalAlign=values.cellVAlign;
   setTableAltText(table,values.title,values.description);
   return tableDone(table)}
  if(kind==="tableOptions"){applyTableOptions(table,result as TableOptionsValues);return tableDone(table)}
  if(kind==="cellOptions"){applyCellOptions(table,cells,result as CellOptionsValues);return tableDone(table)}
  if(kind==="splitCells"){const{columns,rows,mergeFirst}=result as{columns:number;rows:number;mergeFirst:boolean};let target=cell;if(mergeFirst&&cells.length>1){const error=mergeCells(table,cells);if(error){setMessage(error);return}target=cells.find(item=>item.isConnected)??cell}const error=splitCell(table,target,columns,rows);if(error)setMessage(error);setCellSelection([]);return tableDone(table)}
  if(kind==="insertCells"){const choice=result as "right"|"down"|"row"|"column";const grid=tableGrid(table),slot=slotOf(grid,cell);if(!slot)return;if(choice==="row"){if(!insertRow(table,slot.row,"above"))setMessage("A table can have at most 50 rows.")}else if(choice==="column"){if(!insertColumn(table,slot.col,"left"))setMessage("A table can have at most 20 columns.")}else{const error=insertCellShift(table,cell,choice);if(error)setMessage(error)}return tableDone(table)}
  if(kind==="tableSort"){const values=result as SortValues;const keys=values.keys.filter((key,i)=>key.column!==null&&(i===0||values.keys[i-1].column!==null)).map(key=>({column:key.column as number,type:key.type,order:key.order}));const error=sortTableBy(table,keys,{hasHeader:values.hasHeader,caseSensitive:values.caseSensitive,columnOnly:values.columnOnly});if(error)setMessage(error);return tableDone(table)}
  if(kind==="convertToText"){tableToParagraphs(table,result as string);setInsideTable(false);setCellSelection([]);return tableDone(null)}
  if(kind==="tableFormula"){const{formula,format}=result as{formula:string;format:string};const answer=evaluateFormula(table,cell,formula);if("error" in answer){setMessage(answer.error);return}cell.textContent=formatFormulaResult(answer.value,format);setMessage(`${formula.toUpperCase()} = ${cell.textContent}`);return tableDone(table)}
  if(kind==="deleteCells"){const choice=result as "left"|"up"|"row"|"column";const grid=tableGrid(table),slot=slotOf(grid,cell);if(!slot)return;if(choice==="row")deleteRow(table,slot.row);else if(choice==="column")deleteColumn(table,slot.col);else{const error=deleteCellShift(table,cell,choice);if(error)setMessage(error)}if(!table.isConnected)setInsideTable(false);return tableDone(table)}
  if(kind==="bordersShading"){applyBordersShading(table,cells,result as BordersShadingValues);return tableDone(table)}
 };
 // Draw Table / Eraser / Border Painter: act on the cell under the mouse.
 const drawStart=useRef<{x:number;y:number;cell:HTMLTableCellElement|null}|null>(null);
 const nearestSide=(cell:HTMLTableCellElement,x:number,y:number):BorderSide=>{const box=cell.getBoundingClientRect();const distances:[BorderSide,number][]=[["top",y-box.top],["bottom",box.bottom-y],["left",x-box.left],["right",box.right-x]];return distances.sort((a,b)=>a[1]-b[1])[0][0]};
 const neighbour=(table:HTMLTableElement,cell:HTMLTableCellElement,side:BorderSide)=>{const grid=tableGrid(table),slot=slotOf(grid,cell);if(!slot)return null;const r=side==="top"?slot.row-1:side==="bottom"?slot.row+slot.rowSpan:slot.row,c=side==="left"?slot.col-1:side==="right"?slot.col+slot.colSpan:slot.col;return grid.at[r]?.[c]?.cell??null};
 const tableModeMouseDown=(event:MouseEvent<HTMLDivElement>)=>{event.preventDefault();const cell=(event.target as Element).closest("td,th")as HTMLTableCellElement|null;drawStart.current={x:event.clientX,y:event.clientY,cell};const table=cell?.closest("table")as HTMLTableElement|null;
  if(tableMode==="erase"&&cell&&table){const other=neighbour(table,cell,nearestSide(cell,event.clientX,event.clientY));if(!other){setMessage("That is the table's outside edge -- there is no cell beyond it to join.");return}const error=mergeCells(table,[cell,other]);if(error)setMessage("This line can't be erased: the two cells don't form a rectangle.");else tableDone(table);drawStart.current=null;return}
  if(tableMode==="sample"&&cell){const side=nearestSide(cell,event.clientX,event.clientY);const key=({top:"borderTop",right:"borderRight",bottom:"borderBottom",left:"borderLeft"}as const)[side];const saved=cell.dataset[key];let pen:Pen;if(saved&&saved!=="none"){const[style,width,color]=saved.split(" ");pen={style:style as Pen["style"],width:Number(width),color}}else{const css=getComputedStyle(cell);const prop=({top:"Top",right:"Right",bottom:"Bottom",left:"Left"}as const)[side];const px=Number.parseFloat(css.getPropertyValue(`border-${side}-width`))||1;const style=css.getPropertyValue(`border-${side}-style`);const rgb=css.getPropertyValue(`border-${side}-color`).match(/\d+/g)?.slice(0,3).map(Number)??[0,0,0];void prop;pen={style:(["double","dotted","dashed"].includes(style)?style:"solid")as Pen["style"],width:BORDER_WIDTHS.reduce((best,w)=>Math.abs(w*4/3-px)<Math.abs(best*4/3-px)?w:best,0.5),color:rgb.map(v=>v.toString(16).padStart(2,"0")).join("").toUpperCase()}}setTablePen(pen);setTableMode("paint");setMessage("Border style picked up. Border Painter is on: click cell edges to apply it. Press Esc to stop.");drawStart.current=null;return}
  if(tableMode==="paint"&&cell&&table){const side=nearestSide(cell,event.clientX,event.clientY);const value=penValue(tablePen);setCellBorder(cell,side,value);const other=neighbour(table,cell,side);if(other)setCellBorder(other,({top:"bottom",bottom:"top",left:"right",right:"left"}as const)[side],value);tableDone(table);drawStart.current=null}};
 const tableModeMouseUp=(event:MouseEvent<HTMLDivElement>)=>{const start=drawStart.current;drawStart.current=null;if(tableMode!=="draw"||!start)return;const dx=event.clientX-start.x,dy=event.clientY-start.y;if(Math.hypot(dx,dy)<12)return;
  if(start.cell){const table=start.cell.closest("table")as HTMLTableElement;const error=Math.abs(dx)>=Math.abs(dy)?splitCell(table,start.cell,1,(start.cell.rowSpan||1)+1):splitCell(table,start.cell,(start.cell.colSpan||1)+1,1);if(error)setMessage(error);else tableDone(table);return}
  const rows=Math.max(1,Math.min(10,Math.round(Math.abs(dy)/28))),cols=Math.max(1,Math.min(8,Math.round(Math.abs(dx)/90)));const under=document.elementFromPoint(start.x,start.y);let block:Element|null=under&&editor.current?.contains(under)&&under!==editor.current?under:null;while(block&&block.parentElement!==editor.current)block=block.parentElement;insertTableWithSize(rows,cols,"fixed",block??editor.current?.lastElementChild??null);setMessage(`Drew a ${cols} × ${rows} table. Drag inside its cells to split them further.`)};
 useEffect(()=>{if(tableMode==="off")return;const key=(event:globalThis.KeyboardEvent)=>{if(event.key==="Escape"){setTableMode("off");setMessage("")}};document.addEventListener("keydown",key);return()=>document.removeEventListener("keydown",key)},[tableMode]);
 const tableToolsTabs=insideTable&&!submitted?[{id:"table-design",label:"Design",contextLabel:"Table Tools",groups:<TableDesignGroups key={tableRev} state={tableToolsState()} on={onTableTool}/>},{id:"table-layout",label:"Layout",contextLabel:"Table Tools",groups:<TableLayoutGroups key={tableRev} state={tableToolsState()} on={onTableTool}/>}]:[];
 const insertSymbol=(value:string)=>{setDialog(null);if(value)rememberSymbol(value);if(value)insertField(`<span data-field="symbol">${escapeHtml(value)}</span>`)};
 // Page Number > Current Position: the side it lands on comes from the tab stops before the cursor in that header/footer
 // line (none = left, one = center, two = right), as it looks on the page. It was always recorded "left", so a number
 // typed after two tabs (on the right) failed "page number on the right side".
 const tabAlignmentAtCaret=(fallback:string)=>{const selection=getSelection();const range=savedRange.current??(selection&&selection.rangeCount?selection.getRangeAt(0):null);if(!range)return fallback;const node=range.startContainer;const element=(node.nodeType===Node.ELEMENT_NODE?node:node.parentElement)as HTMLElement|null;const zone=element?.closest("header,footer,[data-block-type=header],[data-block-type=footer]");if(!zone)return fallback;const before=document.createRange();before.selectNodeContents(zone);try{before.setEnd(range.startContainer,range.startOffset)}catch{return fallback}const tabs=(before.toString().match(/\t/g)??[]).length;return tabs>=2?"right":tabs===1?"center":"left"};
 const applyPageNumber=(position:string,alignment:string,style:string,format:string,startAt:string)=>{setDialog(null);const side=position==="current"?tabAlignmentAtCaret(alignment):alignment;insertSafe(`<span data-field="page-number|${position}|${side}" class="word-field" contenteditable="false">${escapeHtml(pageNumberText(style,format,startAt))}</span>`);if(position==="current")repairHeaderFooterLines()};
 const removePageNumbers=()=>{setDialog(null);if(!editor.current)return;const fields=[...editor.current.querySelectorAll('[data-field^="page-number"]')];if(!fields.length){setMessage("This document has no page numbers.");return}for(const field of fields)field.remove();changed();setMessage(`Removed ${fields.length} page number${fields.length===1?"":"s"}.`)};
 // Insert > Page Number: Top/Bottom of Page put the number in the header/footer
 // (replacing what was there, as Word does); Current Position puts it at the cursor.
 const pageNumberFormat=useRef<PageNumberFormatValues>({format:"1",includeChapter:false,continueNumbering:true,startAt:1});
 const pageNumberValue=()=>formatPageNumber(pageNumberFormat.current.continueNumbering?1:pageNumberFormat.current.startAt,pageNumberFormat.current.format);
 // Word's header and footer have a centre and a right tab stop: Tab moves the cursor to the next one,
 // so a page number can go on the right of a footer that already has the date on the left. Here the
 // line becomes the same three positions Blank (Three Columns) uses; what was typed stays on the left.
 // In a table, as in Word: Tab goes to the next cell (selecting its text), Shift+Tab to the previous one,
 // and Tab in the last cell adds a new row at the end of the table.
 const tableTab=(back:boolean)=>{const selection=getSelection(),node=selection?.anchorNode,cell=(node?.nodeType===1?node as Element:node?.parentElement)?.closest("td,th")as HTMLTableCellElement|null;if(!selection||!cell||!editor.current?.contains(cell))return false;const table=cell.closest("table")as HTMLTableElement,cells=[...table.querySelectorAll<HTMLTableCellElement>("td,th")].filter(item=>item.closest("table")===table);let target=cells[cells.indexOf(cell)+(back?-1:1)];if(!target){if(back)return true;const row=cell.parentElement as HTMLTableRowElement;if(!insertRow(table,row.rowIndex,"below"))return true;target=table.rows[row.rowIndex+1]?.cells[0];changed()}if(target){target.focus();const range=document.createRange();range.selectNodeContents(target);if(!target.textContent)range.collapse(true);selection.removeAllRanges();selection.addRange(range);savedRange.current=range}return true};
 const headerFooterTab=(back:boolean)=>{const selection=getSelection();if(!selection?.rangeCount||!editor.current)return false;const range=selection.getRangeAt(0);const start=range.startContainer instanceof Element?range.startContainer:range.startContainer.parentElement;const area=start?.closest("header,footer") as HTMLElement|null;if(!area||!editor.current.contains(area))return false;
  const isZone=(node:Node):node is HTMLElement=>node instanceof HTMLElement&&node.style.display==="inline-block"&&node.style.width==="33%";
  let zones=[...area.childNodes].filter(isZone);
  if(zones.length!==3){const make=(align:"left"|"center"|"right")=>{const zone=document.createElement("span");zone.style.display="inline-block";zone.style.width="33%";if(align!=="left")zone.style.textAlign=align;return zone};const left=make("left"),center=make("center"),right=make("right");const tail=document.createRange();tail.setStart(range.endContainer,range.endOffset);tail.setEnd(area,area.childNodes.length);const moved=tail.extractContents();left.append(...[...area.childNodes].filter(node=>!(node instanceof HTMLBRElement)));center.append(...[...moved.childNodes].filter(node=>!(node instanceof HTMLBRElement)&&(node.textContent??"")!==""));area.replaceChildren(left,center,right);zones=[left,center,right];for(const zone of zones)keepPositionTypeable(zone);ensureHeaderFooterMarkers(area);if(!back){placeInPosition(center);changed();return true}}
  const current=Math.max(0,zones.findIndex(zone=>zone.contains(range.startContainer)));ensureHeaderFooterMarkers(area);const target=zones[back?current-1:current+1];if(!target)return true;placeInPosition(target);changed();return true};
 // Cursor into a header/footer position (an empty one gets its line break first so typing lands in it, not in the neighbour).
 const placeInPosition=(zone:HTMLElement)=>{const selection=getSelection();if(!selection)return;const at=caretInPosition(zone);selection.removeAllRanges();selection.addRange(at);savedRange.current=at.cloneRange()};
 // Backspace at the start of a position (Delete at the end of one) deletes the tab before (after) it, as in Word:
 // the text moves back to the previous tab stop (right to centre, centre to left).
 const headerFooterDelete=(forward:boolean)=>{const selection=getSelection();if(!selection?.rangeCount||!editor.current)return false;const range=selection.getRangeAt(0);if(!range.collapsed)return false;const start=range.startContainer instanceof Element?range.startContainer:range.startContainer.parentElement;const area=start?.closest("header,footer")as HTMLElement|null;if(!area||!editor.current.contains(area))return false;const next=mergeHeaderFooterPositions(area,range,forward);if(!next)return false;selection.removeAllRanges();selection.addRange(next);savedRange.current=next.cloneRange();changed();return true};
 const placeAtEnd=(element:HTMLElement)=>{const selection=getSelection();if(!selection)return;const at=document.createRange();at.selectNodeContents(element);at.collapse(false);selection.removeAllRanges();selection.addRange(at);savedRange.current=at.cloneRange()};
 const pageNumberSpan=(position:string,design:{style:string;alignment:string})=>`<span data-field="page-number|${position}|${design.alignment}" data-number-style="${design.style}" class="word-field" contenteditable="false">${escapeHtml(pageNumberLabel(design.style,pageNumberValue()))}</span>`;
 const placePageNumber=(where:string,designId:string)=>{
  const design=(PAGE_NUMBER_GALLERIES as Record<string,{id:string;style:string;alignment:string}[]>)[where]?.find(item=>item.id===designId);
  if(!design||!editor.current)return;
  // At the current position the number sits wherever the cursor is -- e.g. the right-hand cell of a
  // Blank (Three Columns) footer -- so it is recorded with that spot's alignment, as Word places it.
  if(where==="current"){const selection=getSelection();const at=selection?.rangeCount?selection.getRangeAt(0).startContainer:null;const spot=(at instanceof Element?at:at?.parentElement)??null;const align=spot?getComputedStyle(spot).textAlign:"";insertField(pageNumberSpan("current",{...design,alignment:align==="right"||align==="end"?"right":align==="center"?"center":design.alignment}));/* With the cursor at the very end of the line (outside the three positions) the number showed at the right end but was saved with no Tab, next to the centre date (Hindi Word Test 4 Q14, 13 Dec 2026): it now goes into that position and takes its side. */repairHeaderFooterLines();for(const field of editor.current?.querySelectorAll<HTMLElement>(':scope > footer [data-field^="page-number|current|"], :scope > header [data-field^="page-number|current|"]')??[]){const zone=field.parentElement?.closest<HTMLElement>("header > span, footer > span");if(!zone||zone.style.width!=="33%")continue;const side=zone.style.textAlign==="right"?"right":zone.style.textAlign==="center"?"center":"left";field.dataset.field=`page-number|current|${side}`}return}
  const which=where==="bottom"?"footer":"header";
  const html=pageNumberSpan(where==="bottom"?"bottom":"top",design);
  let element=editor.current.querySelector(which)as HTMLElement|null;
  if(element)element.innerHTML=html;else element=insertHeaderFooter(which,html);
  if(element)element.style.textAlign=design.alignment;
  changed();
  focusHeaderFooter(which);
 };
 const applyPageNumberFormat=(values:PageNumberFormatValues)=>{
  setDialog(null);
  pageNumberFormat.current=values;
  const fields=[...(editor.current?.querySelectorAll<HTMLElement>('[data-field^="page-number"]')??[])];
  for(const field of fields){const text=field.textContent??"";const style=field.dataset.numberStyle??(/of/.test(text)?"pageOfX":/^Page/.test(text)?"pageX":/\|/.test(text)?"accentBar":"plain");field.textContent=pageNumberLabel(style,pageNumberValue())}
  if(fields.length)changed();
 };
 const headerFooterMenu=(which:"header"|"footer",value:string)=>{
  if(value==="edit"){editHeaderFooter(which);return}
  if(value==="remove"){if(!editor.current?.querySelector(which)){setMessage(`This document has no ${which}.`);return}removeHeaderFooter(which);return}
  if(value==="save"){saveCustomHeaderFooterStyle(which);return}
  const[kind,index]=value.split(":");
  const list=kind==="custom"?loadCustomHeaderFooterStyles(which).map(item=>item.html):(which==="header"?HEADER_STYLES:FOOTER_STYLES).map(item=>item.html);
  const html=list[Number(index)];
  if(html!==undefined)applyHeaderFooterStyle(which,html);
 };
 const insertQuickTable=(id:string)=>{
  const table=QUICK_TABLES.find(item=>item.id===id);
  if(!table)return;
  const rows=table.rows.map((row,index)=>`<tr>${row.map(cell=>`<td class="border p-2">${cell?index===0?`<strong>${escapeHtml(cell)}</strong>`:escapeHtml(cell):"<br>"}</td>`).join("")}</tr>`).join("");
  insertSafe(`<table data-block-type="table" data-table-layout="window" class="my-3 border-collapse" style="table-layout:auto;width:100%;"><tbody>${rows}</tbody></table>`);
 };
 const insertDateTime=(text:string)=>{setDialog(null);if(text)insertField(`<span data-field="date-time">${escapeHtml(text)}</span>`)};
 // Real Word applies Drop Cap to the current paragraph's first character --
 // no explicit drag-selection is required, matching the annotation that it
 // should work as soon as the cursor is anywhere in a paragraph with text.
 // selectedBlocks() already resolves a collapsed cursor to its containing
 // block (same mechanism the Paragraph dialog relies on), so this needs no
 // separate "is there a selection" check the old implementation had.
 const dropCapParagraph=()=>selectedBlocks().find(block=>block.tagName==="P"||block.tagName==="LI")??null;
 const applyDropCap=(mode:string,fontFamily:string,lines:string,distance:string)=>{
  setDialog(null);
  const block=dropCapParagraph();
  if(!block){setMessage("Place the cursor in a paragraph with text to apply Drop Cap.");return}
  const existing=block.querySelector('[data-drop-cap="true"]')as HTMLElement|null;
  if(existing){const text=document.createTextNode(existing.textContent??"");existing.replaceWith(text);block.normalize()}
  if(mode==="none"){delete block.dataset.dropCapLines;delete block.dataset.dropCapDistance;delete block.dataset.dropCapMargin;changed();return}
  // The first text that has letters: formatting a paragraph (e.g. Character Spacing) can leave an empty text
  // piece at its start, and taking that one made Drop Cap do nothing (Hindi Word Test 5, 22 Nov 2026).
  const first=textNodes(block).find(node=>(node.textContent??"").trim());
  if(!first||!(first.textContent??"").trim()){setMessage("Place the cursor in a paragraph with text to apply Drop Cap.");return}
  // As in Word: a cursor drops the first letter; a selection that starts the paragraph (its first letter,
  // or its whole first word) drops what is selected, up to the end of the first word.
  const characters=[...(first.textContent as string)],capLength=dropCapSelectionLength(block,editorRange(),first),character=characters.slice(0,capLength).join(""),rest=characters.slice(capLength).join("");
  const linesValue=bounded(lines,1,10),distanceValue=Math.max(0,Math.min(2,Number(distance)||0));
  const cap=document.createElement("span");
  // The capital keeps the formatting of the text it came from (font, colour), as the saved run does.
  if(first.parentElement&&first.parentElement!==block&&first.parentElement.tagName==="SPAN")cap.style.cssText=first.parentElement.style.cssText;
  cap.dataset.dropCap="true";
  if(fontFamily&&(APPROVED_WORD_FONTS as readonly string[]).includes(fontFamily))cap.style.fontFamily=cssFontFamily(fontFamily);
  cap.style.float="left";cap.style.marginRight=`${distanceValue}in`;
  // In margin (as in Word): the capital starts at the page's left edge -- a fixed 0.5 in per line shift pushed a
  // whole first word ("Video", 4 lines = 2 in) off the page.
  if(mode==="margin"){cap.dataset.dropCapMargin="true";placeCapInMargin(block,cap,distanceValue)}
  cap.textContent=character;
  if(rest)first.textContent=rest;else(first as ChildNode).remove();
  block.insertBefore(cap,block.firstChild);
  sizeDropCap(cap,block,linesValue);
  block.dataset.dropCapLines=String(linesValue);
  block.dataset.dropCapDistance=String(distanceValue);
  if(mode==="margin")block.dataset.dropCapMargin="true";else delete block.dataset.dropCapMargin;
  changed();
 };
 // Real Word: while editing a header/footer, the document body dims (unless
 // "Show Document Text" is unchecked to keep it) and Header/Footer Tools >
 // Design appears -- the closest equivalent our continuous-scroll editor can
 // genuinely support, since we don't model real page-by-page pagination.
 // Word 2013: while the header or footer is being edited the body text is greyed (hidden
 // with Show Document Text off), the header/footer gets its dashed line and "Header" tag.
 useEffect(()=>{const page=editor.current;if(!page)return;for(const child of[...page.children])if(child.tagName!=="HEADER"&&child.tagName!=="FOOTER")(child as HTMLElement).style.opacity="";if(insideHeaderFooter)page.dataset.hfEditing=insideHeaderFooter;else delete page.dataset.hfEditing;if(insideHeaderFooter&&!showDocumentText)page.dataset.hfHideBody="true";else delete page.dataset.hfHideBody},[insideHeaderFooter,showDocumentText]);
 // Word never lets a selection span the header/footer and the body: a triple-click on the
 // header used to reach into the first paragraph, and typing then merged that paragraph
 // into the header (moving every body paragraph up one place, so none was graded right).
 const clampSelectionToArea=(selection:Selection)=>{const page=editor.current;if(!page||!selection.rangeCount||!selection.anchorNode||!selection.focusNode)return false;
  const blocks=[...page.children].filter(child=>child.tagName!=="HEADER"&&child.tagName!=="FOOTER");
  const area=hfMode.current?page.querySelector<HTMLElement>(`:scope > ${hfMode.current}`):null;
  const first=area??blocks[0],last=area??blocks.at(-1);if(!first||!last)return false;
  const start=document.createRange();start.selectNodeContents(first);start.collapse(true);
  const end=document.createRange();end.selectNodeContents(last);end.collapse(false);
  const inside=(node:Node,offset:number)=>{if(start.comparePoint(node,offset)<0||end.comparePoint(node,offset)>0)return false;if(area)return true;const element=node===page?page.childNodes[offset]as Element|undefined:node.nodeType===1?node as Element:node.parentElement;return!element?.closest?.("header,footer")};
  const clamp=(node:Node,offset:number):[Node,number]=>inside(node,offset)?[node,offset]:start.comparePoint(node,offset)<0||(!area&&page.querySelector(":scope > header")?.contains(node))?[first,0]:[last,last.childNodes.length];
  const [anchorNode,anchorOffset]=clamp(selection.anchorNode,selection.anchorOffset),[focusNode,focusOffset]=clamp(selection.focusNode,selection.focusOffset);
  if(anchorNode===selection.anchorNode&&anchorOffset===selection.anchorOffset&&focusNode===selection.focusNode&&focusOffset===selection.focusOffset)return false;
  selection.setBaseAndExtent(anchorNode,anchorOffset,focusNode,focusOffset);return true};
 const focusHeaderFooter=(which:"header"|"footer",element?:HTMLElement|null)=>{
  const target=element??(editor.current?.querySelector(which)as HTMLElement|null);
  if(!target)return;
  target.scrollIntoView({block:"center",behavior:"smooth"});
  target.focus();
  hfMode.current=which;
  const range=document.createRange();const placeholder=target.querySelector("[data-placeholder]");if(placeholder)range.selectNode(placeholder);else{range.selectNodeContents(target);range.collapse(false)}
  const selection=getSelection();selection?.removeAllRanges();selection?.addRange(range);
  savedRange.current=range;
  setInsideHeaderFooter(which);
 };
 // Real Word always puts the header at the very top of the page and the
 // footer at the very bottom, regardless of where the cursor happened to
 // be -- inserting via the cursor-based insertSafe (like every other
 // Insert-tab command) would drop it wherever the user last clicked in the
 // body. Prepending/appending directly as a real DOM sibling of the other
 // blocks is what actually pushes the body content down/up around it,
 // since they're all just stacked block elements in normal flow -- no
 // extra layout math needed.
 const insertHeaderFooter=(which:"header"|"footer",innerHtml:string)=>{
  if(!editor.current)return null;
  const wrapperClass=which==="header"?"mb-3 border-b-2 border-dashed border-cyan-500 pb-2":"mt-3 border-t-2 border-dashed border-cyan-500 pt-2";
  const element=document.createElement(which);
  element.dataset.blockType=which;
  element.className=wrapperClass;
  element.innerHTML=innerHtml;
  if(which==="header")editor.current.prepend(element);else editor.current.append(element);
  return element;
 };
 // A truly empty element (no text node, no innerHTML at all) is what makes
 // the CSS-only "Header"/"Footer" ghost placeholder in globals.css show up
 // -- it's rendered via :empty::before, so it's never real saved content,
 // unlike the "[Type text]" placeholder the built-in gallery styles insert.
 const editHeaderFooter=(which:"header"|"footer")=>{
  setDialog(null);
  if(!editor.current)return;
  let element=editor.current.querySelector(which)as HTMLElement|null;
  if(!element){element=insertHeaderFooter(which,"");changed()}
  focusHeaderFooter(which,element);
 };
 const applyHeaderFooterStyle=(which:"header"|"footer",innerHtml:string)=>{
  if(!editor.current)return;
  const existing=editor.current.querySelector(which)as HTMLElement|null;
  if(existing)existing.innerHTML=innerHtml;else insertHeaderFooter(which,innerHtml);
  changed();
  setDialog(null);
  focusHeaderFooter(which);
 };
 const removeHeaderFooter=(which:"header"|"footer")=>{setDialog(null);const element=editor.current?.querySelector(which);if(element){element.remove();changed();setMessage(`${which==="header"?"Header":"Footer"} removed.`);if(insideHeaderFooter===which){hfMode.current=null;setInsideHeaderFooter(null)}}};
 const saveCustomHeaderFooterStyle=(which:"header"|"footer")=>{
  const element=editor.current?.querySelector(which)as HTMLElement|null;
  if(!element){setMessage(`Add a ${which} first.`);return}
  const name=promptValue(`Save this ${which} to the gallery as:`,"");
  if(!name)return;
  const list=loadCustomHeaderFooterStyles(which).filter(item=>item.name!==name);
  list.unshift({name:name.slice(0,60),preview:(element.textContent??"").slice(0,120),html:element.innerHTML.slice(0,5000)});
  try{localStorage.setItem(CUSTOM_HEADER_FOOTER_KEY[which],JSON.stringify(list.slice(0,20)))}catch{}
  setMessage(`Saved "${name}" to the ${which} gallery.`);
  setDialog(null);
 };
 const adjustHeaderFooterOffset=(which:"header"|"footer",value:string)=>{const element=editor.current?.querySelector(which)as HTMLElement|null;if(!element)return;const amount=bounded(value,0,10);element.style[which==="header"?"marginTop":"marginBottom"]=`${amount}cm`;changed()};
 const dropEmptyHeaderFooter=()=>{const page=editor.current;if(!page)return;let removed=false;for(const element of page.querySelectorAll<HTMLElement>(":scope > header, :scope > footer")){if((element.textContent??"").trim()===""&&!element.querySelector("img,[data-field],table")){element.remove();removed=true}}if(removed)changed()};
 const closeHeaderFooterRef=useRef<()=>void>(()=>undefined);
 const closeHeaderFooter=()=>{
  if(!editor.current)return;
  editor.current.focus();
  const body=[...editor.current.children].find(child=>child.tagName!=="HEADER"&&child.tagName!=="FOOTER")as HTMLElement|undefined;
  if(body){const range=document.createRange();range.selectNodeContents(body);range.collapse(true);const selection=getSelection();selection?.removeAllRanges();selection?.addRange(range);savedRange.current=range}
  hfMode.current=null;
  setInsideHeaderFooter(null);
  dropEmptyHeaderFooter();
  setMessage("Header and footer closed.");
 };
 useEffect(()=>{closeHeaderFooterRef.current=closeHeaderFooter});
 const applyFontDialog=(values:{bold:boolean;italic:boolean;fontFamily:string;fontSize:string;color:string;underlineStyle:string;underlineColor:string;strike:boolean;doubleStrike:boolean;superscript:boolean;subscript:boolean;smallCaps:boolean;allCaps:boolean;hidden:boolean;outline:boolean;emboss:boolean;textEffects?:TextEffects;charScale:string;charSpacing:string;charPosition:string;kerningEnabled:boolean;kerningMin:string;keepOutline?:boolean})=>{
  // Word applies only what was changed in the dialog: the font, size and colour
  // shown are just the first character's, and re-applying them restyled text
  // (e.g. turned a paragraph into Segoe UI) the student never meant to change.
  const initial=dialog?.kind==="font"?dialog:null;
  // Bold, italic and underline too: re-applying the dialog's starting values made a cell
  // bold (the dialog showed another text's "Bold") when only Double strikethrough was ticked.
  const boldChanged=!initial||values.bold!==initial.bold,italicChanged=!initial||values.italic!==initial.italic,underlineChanged=!initial||values.underlineStyle!==initial.underlineStyle||values.underlineColor!==initial.underlineColor;
  // Strikethrough / Double strikethrough changed in the dialog: the old one is taken off first (clearInnerStrike).
  const strikeChanged=!initial||values.strike!==initial.strike||values.doubleStrike!==initial.doubleStrike;
  // The dialog has no Outline box: "outline" is just what the text already had. Re-applying it
  // drew a new BLACK outline over a red one (Text Effects > Outline > Red, then Font > Advanced
  // spacing on the same text lost the red). An existing outline is kept as it is unless the
  // font colour was changed here. "keepOutline" stops turnOffEffects below from then REMOVING it: Live Exam 27
  // (12 Dec 2026), Q11 red outline on paragraph 5 then Q13 Font > Advanced > Expanded 1.15 on the same paragraph
  // wiped the outline for nearly every student.
  if(initial&&initial.outline&&values.outline&&values.color===initial.color)values={...values,outline:false,color:"",keepOutline:true};
  if(initial){if(values.fontFamily===initial.fontFamily)values={...values,fontFamily:""};if(values.fontSize===initial.fontSize)values={...values,fontSize:""};if(values.color===initial.color&&!values.outline&&!values.emboss)values={...values,color:""}}
  // A table selection (Select Row / Column / cells) formats every selected cell, as in Word.
  withCellsRef.current(()=>applyFontValues(values,{boldChanged,italicChanged,underlineChanged,strikeChanged}));
  setDialog(null);
 };
 const applyFontValues=(values:Parameters<typeof applyFontDialog>[0],{boldChanged,italicChanged,underlineChanged,strikeChanged=true}:{boldChanged:boolean;italicChanged:boolean;underlineChanged:boolean;strikeChanged?:boolean})=>{
  restoreSelection();const selection=getSelection();if(!selection?.rangeCount)return;
  // With just a cursor (no selection) Word formats the word the cursor is in;
  // this used to silently do nothing, so the change seemed applied but wasn't.
  if(selection.isCollapsed){const word=wordRangeAt(selection.getRangeAt(0));if(!word){setMessage("Select the text you want to format first.");return}selection.removeAllRanges();selection.addRange(word)}
  const size=Number(values.fontSize);
  const scale=bounded(values.charScale,1,600),spacing=bounded(values.charSpacing,-100,100),position=bounded(values.charPosition,-100,100),kerningMin=bounded(values.kerningMin,0,72);
  // Real Word: Outline hollows the glyph out entirely (fill becomes
  // transparent, only the stroke -- in the font's own color -- remains
  // visible), regardless of whatever font color was also chosen. Emboss
  // gives a stamped/raised look via a light+dark offset shadow pair and
  // mutes the fill to a mid-gray, since a strong fill color would drown
  // the shadow out. Both are genuine CSS effects, not placeholders.
  const wrapped=wrapEditorRange(selection.getRangeAt(0),{fontWeight:boldChanged?values.bold?"700":"400":undefined,fontStyle:italicChanged?values.italic?"italic":"normal":undefined,fontFamily:values.fontFamily?cssFontFamily(values.fontFamily):undefined,fontSize:Number.isFinite(size)&&size>0?`${size}pt`:undefined,color:values.outline?"transparent":values.emboss?"#808080":values.color||undefined,webkitTextStroke:values.outline?`1px ${values.color||"#000000"}`:undefined,textShadow:values.emboss?"1px 1px 0 rgba(255,255,255,.85),-1px -1px 0 rgba(0,0,0,.55)":undefined,...(underlineChanged?{textDecorationLine:values.underlineStyle!=="none"?"underline":"none",textDecorationStyle:values.underlineStyle==="none"?"solid":underlineCssStyle(values.underlineStyle),textDecorationColor:values.underlineStyle!=="none"&&values.underlineColor?values.underlineColor:undefined}:{}),verticalAlign:values.superscript?"super":values.subscript?"sub":undefined,fontVariant:values.smallCaps?"small-caps":undefined,textTransform:values.allCaps?"uppercase":undefined,opacity:values.hidden?"0.4":undefined,...(scale!==100?{display:"inline-block",transform:`scaleX(${scale/100})`,transformOrigin:"left"}:{}),...(spacing!==0?{letterSpacing:`${spacing}pt`}:{}),...(position!==0?{position:"relative",top:`${-position}pt`}:{}),fontKerning:values.kerningEnabled?"normal":undefined},{...(values.doubleStrike?{doubleStrike:"true"}:{}),...(values.smallCaps?{smallCaps:"true"}:{}),...(values.allCaps?{allCaps:"true"}:{}),...(values.hidden?{hidden:"true"}:{}),...(values.outline?{outline:"true"}:{}),...(values.emboss?{emboss:"true"}:{}),...(underlineChanged&&values.underlineStyle!=="none"?{underlineStyle:values.underlineStyle}:{}),...(underlineChanged&&values.underlineStyle!=="none"&&values.underlineColor?{underlineColor:values.underlineColor.replace("#","")}:{}),...(scale!==100?{charScale:String(scale)}:{}),...(spacing!==0?{charSpacing:String(spacing)}:{}),...(position!==0?{charPosition:String(position)}:{}),...(values.kerningEnabled?{kerningEnabled:"true",kerningMin:String(kerningMin)}:{})});
  if(wrapped){
   for(const target of wrapped.spans){
   // Format Text Effects (Font > Text Effects…): the chosen effects replace any inside the selection.
   if(values.textEffects){clearTextEffects(target);if(hasTextEffects(values.textEffects))applyTextEffects(target,values.textEffects)}
   clearInnerRunStyles(target,[...(boldChanged?["fontWeight"]:[]),...(italicChanged?["fontStyle"]:[]),...(values.fontFamily?["fontFamily"]:[]),...(Number.isFinite(size)&&size>0?["fontSize"]:[]),...(values.color||values.outline||values.emboss?["color"]:[]),...(spacing!==0?["letterSpacing"]:[])],{unwrapBold:boldChanged&&!values.bold,unwrapItalic:italicChanged&&!values.italic});
   // The strikethrough gets its own inner span: one shared text-decoration
   // drew a double strikethrough in the underline's colour and turned a
   // Dot-dot-dash underline into a double line (CSS has one style and one
   // colour per element). Word draws strikethrough in the font colour.
   if(strikeChanged)clearInnerStrike(target);
   // A new underline style (or "(none)") replaces the underline the text already had.
   if(underlineChanged)clearInnerUnderline(target);
   // An effect unticked in the dialog (Emboss, Outline, Small caps, All caps, Hidden) is REMOVED: from layers inside the
   // selection, and -- marked "false" on this layer -- over a layer around it. It used to be only ever added, so
   // "remove the Emboss from the footer" left the footer embossed (found building Hindi Word Test 22, 30 Nov 2026).
   turnOffEffects(target,values.keepOutline?{...values,outline:true}:values);
   if(values.strike||values.doubleStrike){const strike=document.createElement("span");strike.style.textDecorationLine="line-through";strike.style.textDecorationStyle=values.doubleStrike?"double":"solid";strike.style.textDecorationColor="currentColor";strike.append(...target.childNodes);target.append(strike)}
      }
savedRange.current=wrapped.range;repairHeaderFooterLines();changed();
  }
 };
 const applyParagraphDialog=(values:{alignment:string;marginLeft:string;marginRight:string;specialIndentMode:string;specialIndentAmount:string;spaceBefore:string;spaceAfter:string;lineSpacing:string;hyphens:boolean;lineNumbers:boolean})=>{
  const blocks=selectedBlocks();
  if(!blocks.length){setDialog(null);return}
  const left=bounded(values.marginLeft,0,10),right=bounded(values.marginRight,0,10),before=bounded(values.spaceBefore,0,500),after=bounded(values.spaceAfter,0,500),indentAmount=bounded(values.specialIndentAmount,0,10);
  // Like Word, only what was changed in the dialog is applied. Re-applying
  // every box set settings nobody touched (a bulleted paragraph picked up
  // 1.5 line spacing just from setting its spacing after).
  const initial=dialog?.kind==="paragraph"?dialog:null;
  const changedField=(key:keyof typeof values)=>!initial||values[key]!==initial[key];
  for(const block of blocks){
   if(changedField("alignment"))block.style.textAlign=values.alignment;
   if(changedField("marginLeft"))block.style.marginLeft=`${left}in`;
   if(changedField("marginRight"))block.style.marginRight=`${right}in`;
   if(changedField("spaceBefore"))block.style.marginTop=`${before}pt`;
   if(changedField("spaceAfter"))block.style.marginBottom=`${after}pt`;
   if(changedField("lineSpacing"))block.style.lineHeight=values.lineSpacing;
   if(changedField("specialIndentMode")||changedField("specialIndentAmount")){
    if(values.specialIndentMode==="none"){delete block.dataset.specialIndentMode;delete block.dataset.specialIndentAmount;block.style.textIndent=""}
    else{block.dataset.specialIndentMode=values.specialIndentMode;block.dataset.specialIndentAmount=`${indentAmount}in`;block.style.textIndent=values.specialIndentMode==="hanging"?`-${indentAmount}in`:`${indentAmount}in`}
   }
   if(changedField("hyphens"))block.style.hyphens=values.hyphens?"auto":"";
   if(changedField("lineNumbers"))block.classList.toggle("editor-line-numbers",values.lineNumbers);
  }
  setDialog(null);
  changed();
 };
 // Margins are kept in data-margins (what is saved and graded); the page's real padding adds the
 // gutter (Page Setup > Gutter) on its side, so a margin answer is the same with or without one.
 const setPageMargins=(margins:MarginsCm,gutter?:{cm:number;position:"left"|"top"})=>{const page=editor.current;if(!page)return;const g=gutter??{cm:Number(page.dataset.gutter??0)/10,position:(page.dataset.gutterPosition==="top"?"top":"left")as "left"|"top"};const clamp=(value:number)=>Math.min(9.99,Math.max(0,value));const m={top:clamp(margins.top),bottom:clamp(margins.bottom),left:clamp(margins.left),right:clamp(margins.right)};page.dataset.margins=paddingText(m);if(g.cm>0){page.dataset.gutter=String(Math.round(g.cm*1000)/100);page.dataset.gutterPosition=g.position}else{delete page.dataset.gutter;delete page.dataset.gutterPosition}page.style.padding=g.cm>0?renderedPadding(m,g.cm,g.position):paddingText(m);changed()};
 const currentMargins=():MarginsCm=>parsePadding(editor.current?.dataset.margins||editor.current?.style.padding)??{top:2,right:2,bottom:2,left:2};
 const applyMargins=(top:string,right:string,bottom:string,left:string)=>{const cm=(value:string,fallback:number)=>{const number=Number.parseFloat(value);return Number.isFinite(number)?number/10:fallback};setDialog(null);setPageMargins({top:cm(top,2),right:cm(right,2),bottom:cm(bottom,2),left:cm(left,2)})};
 // DESIGN > Watermark (gallery, Custom Watermark…, Remove Watermark): the settings are kept on the page
 // element and saved in pageLayout; WatermarkLayer draws them.
 const currentWatermark=():WatermarkValues=>{const page=editor.current;if(!page?.dataset.watermark)return{...DEFAULT_WATERMARK};return{kind:"text",text:page.dataset.watermark,font:page.dataset.watermarkFont||"Calibri",size:page.dataset.watermarkSize==="auto"||!page.dataset.watermarkSize?"Auto":page.dataset.watermarkSize,color:page.dataset.watermarkColor||"C0C0C0",semitransparent:page.dataset.watermarkSemitransparent!=="false",layout:page.dataset.watermarkLayout==="horizontal"?"horizontal":"diagonal"}};
 const applyWatermark=(values:WatermarkValues,keepOpen=false)=>{if(!keepOpen)setDialog(null);const page=editor.current;if(!page)return;if(values.kind==="none"||!values.text.trim()){for(const key of["watermark","watermarkFont","watermarkSize","watermarkColor","watermarkSemitransparent","watermarkLayout"])delete page.dataset[key]}else{page.dataset.watermark=values.text.trim().slice(0,40);page.dataset.watermarkFont=values.font;page.dataset.watermarkSize=values.size==="Auto"?"auto":values.size;page.dataset.watermarkColor=values.color.replace("#","").toUpperCase();page.dataset.watermarkSemitransparent=String(values.semitransparent);page.dataset.watermarkLayout=values.layout}changed()};
 const applyPageColor=(value:string)=>{setDialog(null);if(/^#[0-9a-f]{6}$/i.test(value))pageStyle("backgroundColor",value);else if(!value)pageStyle("backgroundColor","")};
 const applyColumns=(value:string)=>{setDialog(null);pageStyle("columnCount",String(bounded(value,1,6)))};
 const applyPageSize=(value:string)=>{setDialog(null);const width=PAGE_SIZE_WIDTHS[value.toLowerCase()];if(width)pageStyle("maxWidth",`${width}px`)};
 const applyZoom=(value:string)=>{setDialog(null);setView(v=>({...v,zoom:bounded(value,10,500)}))};
 const applySort=(value:string)=>{setDialog(null);if(!editor.current)return;sortSelectedBlocks(editor.current,selectedBlocks(),value==="Descending"?"desc":"asc");changed()};
 const applyListStyle=(kind:"ul"|"ol",value:string)=>{
  restoreSelection();
  const blocks=selectedBlocks();
  const ids=blocks.map(block=>block.id).filter(Boolean);
  const findList=(block:HTMLElement)=>(block.matches(kind)?block:null)??(block.querySelector(kind)as HTMLElement|null)??(block.closest(kind)as HTMLElement|null);
  const inList=blocks.some(block=>findList(block));
  // The Bullets / Numbering button itself (not its ▾ library), as in Word: on with the default style,
  // or off when the selection already has that list.
  if(value==="toggle")value=inList?"none":kind==="ul"?"bullet-disc":"decimal";
  // Word keeps the paragraphs selected after bullets or numbering go on or off (so a second click,
  // or the next format, reaches all of them); the browser's list command collapsed the selection.
  const keys=blocks.flatMap(block=>block.matches("ul,ol")?[...block.children]:[block]).map(blockKey).filter(Boolean);
  const reselect=()=>{const page=editor.current;if(!page||!keys.length)return;const found=[...page.querySelectorAll<HTMLElement>(":scope > p, li")].filter(item=>keys.includes(blockKey(item)));if(!found.length)return;const texts=(item:HTMLElement)=>{const walker=document.createTreeWalker(item,NodeFilter.SHOW_TEXT,{acceptNode:text=>(text.textContent??"").trim()?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP});const all:Text[]=[];for(let node=walker.nextNode();node;node=walker.nextNode())all.push(node as Text);return all};const first=texts(found[0])[0],last=texts(found[found.length-1]).at(-1);if(!first||!last)return;const range=document.createRange();range.setStart(first,0);range.setEnd(last,last.length);const selection=getSelection();selection?.removeAllRanges();selection?.addRange(range);savedRange.current=range.cloneRange()};
  // Taking bullets/numbering off: the browser's list command merged several selected items into one
  // paragraph (and grading goes by paragraph position), so each selected item becomes its own <p>
  // again, keeping its spacing/indent/border, and the rest of the list stays a list.
  if(value==="none"){
   if(!inList)return;
   const page=editor.current;
   const items=page?[...page.querySelectorAll<HTMLElement>(`${kind} > li`)].filter(item=>keys.includes(blockKey(item))):[];
   if(!page||!items.length){exec(kind==="ul"?"insertUnorderedList":"insertOrderedList");reselect();return}
   for(const list of new Set(items.map(item=>item.parentElement as HTMLElement))){
    const parts:HTMLElement[]=[];let rest:HTMLElement|null=null;
    for(const child of [...list.children]as HTMLElement[]){
     if(items.includes(child)){rest=null;const paragraph=document.createElement("p");for(const attr of [...child.attributes])if(attr.name!=="data-list-style")paragraph.setAttribute(attr.name,attr.value);while(child.firstChild)paragraph.appendChild(child.firstChild);parts.push(paragraph)}
     else{if(!rest){rest=list.cloneNode(false)as HTMLElement;rest.removeAttribute("id");parts.push(rest)}rest.appendChild(child)}
    }
    list.replaceWith(...parts);
   }
   changed();reselect();return;
  }
  const droppedCaps=inList?[]:blocks.flatMap(block=>{const cap=block.querySelector<HTMLElement>('[data-drop-cap="true"]');if(!cap)return[];const after=textNodes(block).find(node=>!cap.contains(node)&&Boolean(cap.compareDocumentPosition(node)&Node.DOCUMENT_POSITION_FOLLOWING));if(after){after.textContent=(cap.textContent??"")+(after.textContent??"");cap.remove()}else cap.replaceWith(document.createTextNode(cap.textContent??""));block.normalize();return[{text:(block.textContent??"").trim(),length:[...(cap.textContent??"")].length||1,lines:Number(block.dataset.dropCapLines)||3,distance:Number(block.dataset.dropCapDistance)||0,margin:block.dataset.dropCapMargin==="true"}]});
  // As in Word: Bullets on a numbered list (or Numbering on a bulleted one) turns that list into the other kind, items and all.
  // The browser's list command took the list away instead (the items became plain paragraphs).
  const otherKind=kind==="ul"?"ol":"ul";
  const otherLists=inList?[]:[...new Set(blocks.map(block=>(block.matches(otherKind)?block:block.closest(otherKind))as HTMLElement|null).filter((list):list is HTMLElement=>Boolean(list)))];
  for(const list of otherLists){const next=document.createElement(kind);for(const attr of [...list.attributes])next.setAttribute(attr.name,attr.value);while(list.firstChild)next.appendChild(list.firstChild);list.replaceWith(next)}
  if(!inList&&!otherLists.length)exec(kind==="ul"?"insertUnorderedList":"insertOrderedList");
  for(const cap of droppedCaps){const item=[...(editor.current?.querySelectorAll<HTMLElement>("li,:scope > p")??[])].find(element=>(element.textContent??"").trim()===cap.text);if(!item||item.querySelector("[data-drop-cap]"))continue;item.dataset.dropCapLines=String(cap.lines);item.dataset.dropCapDistance=String(cap.distance);if(cap.margin)item.dataset.dropCapMargin="true";/* only the first character moves into the capital: rewriting a whole span would flatten the formatting inside it */const first=textNodes(item).find(node=>(node.textContent??"").trim());if(!first)continue;const characters=[...(first.textContent as string)];const big=document.createElement("span");big.dataset.dropCap="true";big.style.float="left";big.style.lineHeight=".8";big.style.fontSize=`${cap.lines}em`;big.style.marginRight=`${cap.distance}in`;if(cap.margin){big.dataset.dropCapMargin="true";placeCapInMargin(item,big,cap.distance)}big.textContent=characters.slice(0,cap.length).join("");if(characters.length>cap.length)first.textContent=characters.slice(cap.length).join("");else(first as ChildNode).remove();item.insertBefore(big,item.firstChild)}
  const lists=new Set<HTMLElement>();
  for(const id of ids){const block=editor.current?.querySelector<HTMLElement>(`#${CSS.escape(id)}`);const list=block&&findList(block);if(list)lists.add(list)}
  const selectionList=getSelection()?.anchorNode?.parentElement?.closest(kind)as HTMLElement|null;
  if(selectionList)lists.add(selectionList);
  if(lists.size){
   for(const list of lists){
    // execCommand sometimes nests the new <ul>/<ol> inside the original block wrapper
    // instead of replacing it, which the save model can't see (only top-level <li>/<ul>/<ol>
    // editor children round-trip as list-item blocks) -- hoist it back out when that happens.
    // Never out of a table: there the top-level element is the table itself, and replacing it with the list destroyed
    // the table (students who put bullets on a selection reaching the table lost it -- every table question 0).
    if(!list.isConnected||list.closest("td,th"))continue;
    let hoisted=list;
    while(hoisted.parentElement&&hoisted.parentElement!==editor.current)hoisted=hoisted.parentElement;
    if(hoisted!==list&&hoisted.tagName!=="TABLE"&&editor.current?.contains(hoisted))hoisted.replaceWith(list);
    list.dataset.listStyle=value;for(const child of list.children){const item=child as HTMLElement;item.dataset.listStyle=value;if(value.startsWith("multilevel-")){if(!/^[1-9]$/.test(item.dataset.listLevel??""))item.dataset.listLevel="1"}else delete item.dataset.listLevel}
   }
   changed();
  }
  reselect();
 };
 const onValueCommand=(id:string,value:string)=>{
  const capabilityId=({lineSpacingAction:"lineSpacing",dropCapAction:"dropCap",marginsAction:"margins",pageSizeAction:"pageSize",columnsAction:"columns",watermarkAction:"watermark"}as Record<string,string>)[id]??id;
  if(submitted||!isWordCommandEnabled(capabilities,capabilityId))return;
  if(editor.current){const used=new Set((editor.current.dataset.operations??"").split(",").filter(Boolean));used.add(capabilityId);editor.current.dataset.operations=[...used].slice(0,256).join(",")}
  if(id==="insertTable"){const grid=/^grid:(\d+)x(\d+)$/.exec(value);if(grid)insertTableWithSize(Number(grid[1]),Number(grid[2]));else if(value==="dialog")setDialog({kind:"insertTableCustom"});else if(value==="draw"){setTableMode("draw");setMessage("Draw Table: drag on the page to draw a table, or drag inside a cell to split it. Press Esc to stop.")}else if(value==="convert"){const paragraphs=selectedBlocks().filter(block=>block.tagName==="P"||block.tagName==="LI");if(!paragraphs.length){setMessage("Select the paragraphs to convert first (text separated by tabs or commas).");return}convertParagraphs.current=paragraphs;setDialog({kind:"convertTextToTable",rows:paragraphs.length,texts:paragraphs.map(block=>block.textContent??"")})}else if(value==="excel"){insertTableWithSize(5,4,"fixed");setTimeout(()=>{const tables=[...(editor.current?.querySelectorAll("table")??[])]as HTMLTableElement[];const table=tables.find(item=>!item.dataset.tableStyle&&[...item.rows].every(row=>[...row.cells].every(cell=>(cell.textContent??"")==="")));if(table){setTableStyle(table,"grid-1-light");setStyleOption(table,"firstColumn",false);setStyleOption(table,"bandedRows",false);[...table.rows][0].querySelectorAll("td").forEach((cell,index)=>{cell.textContent=String.fromCharCode(65+index)});for(const row of [...table.rows].slice(1))for(const cell of row.cells)cell.replaceChildren(document.createElement("br"));tableDone(table)}setMessage("Excel Spreadsheet: inserted as a spreadsheet-style table (columns A–D). Use Layout > Formula for =SUM(ABOVE) and other totals.")},0)}else if(value.startsWith("quick:"))insertQuickTable(value.slice(6));return}
  if(id==="header"||id==="footer"){headerFooterMenu(id,value);return}
  if(id==="pageNumber"){if(value==="format")setDialog({kind:"pageNumberFormat",...pageNumberFormat.current});else if(value==="remove")removePageNumbers();else{const[where,design]=value.split(":");placePageNumber(where,design)}return}
  if(id==="symbol"){if(value==="more")setDialog({kind:"symbol"});else if(value.startsWith("char:"))insertSymbol(value.slice(5));return}
 if(id==="changeCase"){restoreSelection();const selection=getSelection();if(selection?.rangeCount){const range=changeEditorRangeCase(selection.getRangeAt(0),value as "upper"|"lower"|"title"|"sentence"|"toggle");if(range){savedRange.current=range;changed()}}return}
  if(id==="bullets"){applyListStyle("ul",value);return}
  if(id==="numbering"){applyListStyle("ol",value);return}
  if(id==="multilevelList"){applyListStyle("ol",value);return}
  if(id==="textEffects"){if(value.startsWith("fill:"))applyOutline("none",value.slice(5));else applyOutline(value.replace(/^outline:/,""));return}
  if(id==="lineSpacing"){const blocks=selectedBlocks();for(const block of blocks)block.style.lineHeight=value;if(blocks.length)changed();return}
  if(id==="lineSpacingAction"){if(value==="options"){/* Word 2013: Line Spacing Options... opens the Paragraph dialog. */if(allowed("paragraphDialog"))run("paragraphDialog");else setDialog({kind:"lineSpacingOptions",before:"0",after:"8",specialIndentMode:"none",specialIndentAmount:"0.5"});return}const blocks=selectedBlocks();for(const block of blocks)block.style[value==="add-space-before"?"marginTop":"marginBottom"]=value==="add-space-before"?"12pt":"0pt";if(blocks.length)changed();return}
  if(id==="borders"){if(value==="horizontal-line"){insertHorizontalLine();return}
   if(value==="draw-table"){onTableTool("draw");return}
   if(value==="view-gridlines"){onTableTool("gridlines");return}
   // In a table the Home Borders menu borders the selected cells, as in Word.
   if(tableCell()){if(value==="borders-shading")onTableTool("bordersDialog");else onTableTool("borders",value);return}
   if(value==="borders-shading"){setDialog({kind:"paragraphBorders",initial:paragraphBorderValues()});return}
   if(value==="diagonalDown"||value==="diagonalUp"||value==="insideV"){setMessage("That border applies to table cells.");return}
   const line=lastBorderLine.current;
   /* Like Word 2013: Inside (Horizontal) Border adds the lines between the paragraphs and keeps a border they already have (Outside Borders then Inside Horizontal Border = a box with a line between). */
   if(value==="inside"||value==="insideH"){const between=selectedBlocks().slice(1);for(const block of between){const kept=currentBorderSides(block);if(kept.length&&!(kept.length===1&&kept[0]==="top")){setBlockBorderSides(block,[...new Set([...kept,"top"])],line);continue}if(line){setBlockBorderSides(block,["top"],line);continue}applyBorderStyle(block,"top");block.dataset.borderKind="top"}if(between.length)changed();else setMessage("Inside borders go between paragraphs: select two or more paragraphs.");return}
   const blocks=selectedBlocks();for(const block of blocks){if((BORDER_SIDES as readonly string[]).includes(value)){const current=currentBorderSides(block);setBlockBorderSides(block,current.includes(value as"top")?current.filter(side=>side!==value):[...current,value],line);continue}if(line&&(value==="all"||value==="outside")){setBlockBorderSides(block,[...BORDER_SIDES],line);continue}applyBorderStyle(block,value);if(value==="none")delete block.dataset.borderKind;else block.dataset.borderKind=value}if(blocks.length)changed();return}
  if(id==="dropCap"){applyDropCap(value,"","3","0");return}
  if(id==="dropCapAction"){if(value==="options"){const block=dropCapParagraph();const existing=block?.querySelector('[data-drop-cap="true"]')as HTMLElement|null;setDialog({kind:"dropCapOptions",position:block?.dataset.dropCapMargin==="true"?"margin":existing?"dropped":"none",fontFamily:existing?.style.fontFamily?approvedFont(existing.style.fontFamily)??"":"",lines:block?.dataset.dropCapLines??"3",distance:block?.dataset.dropCapDistance??"0"})}return}
  if(id==="margins"){const preset=MARGIN_PRESET_VALUES[value];if(preset)applyMargins(...preset);return}
  if(id==="marginsAction"){if(value==="custom")openPageSetup("margins");return}
  if(id==="watermark"){const [text,layout]=value.split("|");applyWatermark({...DEFAULT_WATERMARK,text,layout:layout==="horizontal"?"horizontal":"diagonal"});return}if(id==="watermarkAction"){if(value==="remove")applyWatermark({...DEFAULT_WATERMARK,kind:"none"});else setDialog({kind:"watermark",values:currentWatermark()});return}if(id==="orientation"){setDialog(null);const parts=ratioParts(editor.current?.style.aspectRatio??"")??[1,1.414];const [a,b]=parts;const wantLandscape=value==="landscape";if((a>b)!==wantLandscape){const width=Number.parseFloat(editor.current?.style.maxWidth??"")||PAPER_WIDTH_PX.a4,portrait=paperFromWidth(width),landscape=PAPER_SIZES.find(paper=>Math.abs(Math.round(paper.height*96/2.54)-width)<1);pageStyle("maxWidth",`${wantLandscape?(portrait?Math.round(portrait.height*96/2.54):Math.round(width*b/a)):(landscape?PAPER_WIDTH_PX[landscape.id]:Math.round(width*b/a))}px`);pageStyle("aspectRatio",`${b} / ${a}`)}return}
  if(id==="pageSize"){const width=PAGE_SIZE_WIDTHS[value];const paper=PAPER_SIZES.find(size=>size.id===value);if(width&&paper){setDialog(null);const landscape=pageOrientation()==="landscape";pageStyle("maxWidth",`${landscape?Math.round(paper.height*96/2.54):width}px`);pageStyle("aspectRatio",paperRatio(value,landscape)!)}return}
  if(id==="pageSizeAction"){if(value==="custom")openPageSetup("paper");return} // Word: More Paper Sizes… opens Page Setup on its Paper tab (every size, B4 (JIS) and A3 included).
  if(id==="columns"){setDialog(null);pageStyle("columnCount",value);return}
  if(id==="columnsAction"){if(value==="custom")setDialog({kind:"columns",value:editor.current?.style.columnCount||"1"});return}
 };
 // Real Word scales a freshly inserted picture down to a reasonable default
 // size instead of stretching it to the page width -- a phone photo (often
 // several thousand pixels wide) inserted with only max-width:100% filled
 // almost the entire page. Capping both dimensions (not just width) keeps
 // the aspect ratio, still never upscales a genuinely small image past its
 // natural size, and matches Word's own default insert size closely enough
 // (roughly 3.3in at 96dpi) to no longer dominate the page.
 const uploadImage=(file:File|null)=>{if(!file)return;if(!["image/png","image/jpeg","image/webp","image/gif"].includes(file.type)||file.size>512*1024){setMessage("Use a PNG, JPEG, WebP, or GIF image no larger than 512 KB.");return}const reader=new FileReader();reader.onload=()=>{const src=String(reader.result);if(/^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(src))insertSafe(`<figure data-block-type="image"><img src="${src}" alt="Inserted picture" style="max-width:320px;max-height:320px;width:auto;height:auto"><figcaption>Inserted picture</figcaption></figure>`)};reader.readAsDataURL(file)};
 // finalSubmitting drives a full-screen overlay below -- without it, the
 // ONLY feedback during this await was the small "Autosave: Submitting…"
 // line in the footer status bar, easy to miss entirely under exam
 // pressure. Reported live: when the underlying save is slow (this same
 // network round trip, subject to the same Supabase-latency swings
 // documented in recordManagedAttempt), a student staring at an
 // unchanged document with no obvious "this is working" signal
 // reasonably concludes the page has frozen. The overlay doesn't make
 // the network call any faster, but it makes the wait unmistakable and
 // reassuring instead of ambiguous.
 // Final submit. Manual submit asks first with an in-page dialog (not the browser's confirm()),
 // and every failure is shown in an in-page message. When the exam clock runs out `autoSubmit`
 // flips to true and the test is submitted without any button press (see the effect below).
 const[confirmSubmitOpen,setConfirmSubmitOpen]=useState(false),[submitProblem,setSubmitProblem]=useState<string|null>(null),submitting=useRef(false);
 const submitNow=async(auto=false):Promise<boolean>=>{
  if(!editor.current||submitting.current)return false;
  submitting.current=true;
  if(autosaveTimer.current){clearTimeout(autosaveTimer.current);autosaveTimer.current=null}
  setStatus(oneTimeSubmit?"Submitting…":"Saving…");if(oneTimeSubmit)setFinalSubmitting(true);
  const fail=(message:string)=>{setStatus(message);setFinalSubmitting(false);submitting.current=false;if(!auto)setSubmitProblem(message);return false};
  try{
   const snapshot=toSnapshot(editor.current);const result=await(submitAction??submitWordDocument)(attemptId,snapshot);
   if(!result.ok){
    // Already finalised (e.g. the automatic submit won the race): just go to the result.
    if(oneTimeSubmit&&/already submitted/i.test(result.error)){setSubmitted(true);(afterSubmit?afterSubmit():router.push(`/typing/word-efficiency/results/${attemptId}`));return true}
    return fail(result.error)
   }
   onSaved?.(snapshot);
   if(oneTimeSubmit){setSubmitted(true);setStatus("Test submitted successfully");(afterSubmit?afterSubmit():router.push(`/typing/word-efficiency/results/${attemptId}`))}else{lastAutosave.current=snapshot;setStatus("Saved");submitting.current=false}
   return true
  }catch(error){
   if(isStaleServerActionError(error)){setStaleDeploy(true);return fail("A newer version of this page was published. Refresh the page, then submit again -- nothing was lost.")}
   return fail(process.env.NODE_ENV==="development"&&error instanceof Error?`Submission failed: ${error.message}`:"Submission failed. Check your internet connection and try again.")
  }
 };
 const submit=()=>{if(!editor.current||submitted)return;if(submitConfirmMessage)setConfirmSubmitOpen(true);else void submitNow(false)};
 useEffect(()=>{
  if(!autoSubmit||mode!=="attempt"||submitted)return;
  let cancelled=false;
  const sleep=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
  void(async()=>{
   // Wait a moment so the saved document has been drawn into the editor before it is read.
   await sleep(1200);
   for(let attempt=0;attempt<6&&!cancelled;attempt++){if(await submitNow(true)||submittedRef.current)return;await sleep(2500)}
   if(!cancelled)setSubmitProblem("Time is up, but your test could not be submitted automatically. Check your internet connection, then press Submit.");
  })();
  return()=>{cancelled=true};
 },[autoSubmit]); // eslint-disable-line react-hooks/exhaustive-deps -- runs once when the clock expires
 const hfKind=insideHeaderFooter;
 const headerFooterDoubleClick=(event:MouseEvent<HTMLDivElement>)=>{if(submitted||view.mode==="reading"||!editor.current)return;
  const target=event.target as Element;
  // The line is only a few pixels tall (Hindi Test 25 Q10: students' double-clicks missed it), so a double-click within 6 px of it counts.
  const ruled=(target.closest('[data-horizontal-line="true"]')as HTMLElement|null)??[...editor.current.querySelectorAll<HTMLElement>('[data-horizontal-line="true"]')].find(line=>{const box=line.getBoundingClientRect();return event.clientX>=box.left&&event.clientX<=box.right&&event.clientY>=box.top-6&&event.clientY<=box.bottom+6})??null;if(ruled&&editor.current.contains(ruled)&&ruled.querySelector("[data-hl-bar]")){event.preventDefault();openHorizontalLine(ruled);return}const area=target.closest("header,footer");
  if(area){if(!insideHeaderFooter)focusHeaderFooter(area.tagName.toLowerCase()as"header"|"footer",area as HTMLElement);return}
  if(insideHeaderFooter){event.preventDefault();closeHeaderFooter();const point=document.caretRangeFromPoint?.(event.clientX,event.clientY);if(point&&editor.current.contains(point.startContainer)&&!(point.startContainer.parentElement?.closest("header,footer"))){getSelection()?.removeAllRanges();getSelection()?.addRange(point)}return}
  // Word: double-click the top or bottom margin of any page (the header and footer show on every page).
  const page=editor.current,css=(name:string)=>Number.parseFloat(page.style.getPropertyValue(name))||0,zoomScale=view.zoom/100||1;
  const stepPx=css("--word-page-step"),bodyTop=css("--word-body-top"),bodyBottom=css("--word-body-bottom");
  if(stepPx>0&&bodyBottom>0){const y=((event.clientY-page.getBoundingClientRect().top)/zoomScale)%stepPx;if(y<bodyTop){event.preventDefault();editHeaderFooter("header");return}if(y>bodyBottom){event.preventDefault();editHeaderFooter("footer")}return}
  const blocks=[...page.children].filter(child=>child.tagName!=="HEADER"&&child.tagName!=="FOOTER");
  const first=blocks[0]?.getBoundingClientRect(),last=blocks.at(-1)?.getBoundingClientRect();
  if(first&&event.clientY<first.top){event.preventDefault();editHeaderFooter("header");return}
  if(last&&event.clientY>last.bottom){event.preventDefault();editHeaderFooter("footer")}};
 useEffect(()=>{if(!insideHeaderFooter)return;const key=(event:globalThis.KeyboardEvent)=>{if(event.key==="Escape"&&!dialog){event.preventDefault();closeHeaderFooterRef.current()}};document.addEventListener("keydown",key);return()=>document.removeEventListener("keydown",key)},[insideHeaderFooter,dialog]);
 const hfOffsetCm=(which:"header"|"footer")=>{const element=editor.current?.querySelector(which)as HTMLElement|null;const raw=element?.style[which==="header"?"marginTop":"marginBottom"]??"";const number=Number.parseFloat(raw);if(!Number.isFinite(number))return 1.25;return Math.round((raw.endsWith("in")?number*2.54:raw.endsWith("mm")?number/10:raw.endsWith("pt")?number*2.54/72:number)*100)/100};
 const onHeaderFooterTool=(action:HeaderFooterAction,value="")=>{if(submitted)return;
  const fileName=original.source?.fileName??"";
  if(action==="dateTime"){run("dateTime");return}
  if(action==="fileName"||action==="documentTitle"){if(fileName)insertSafe(escapeHtml(action==="fileName"?fileName:fileName.replace(/\.[^.]+$/,"")));return}
  if(action==="picture"){run("insertPicture");return}
  if(action==="goToHeader"){editHeaderFooter("header");return}
  if(action==="goToFooter"){editHeaderFooter("footer");return}
  if(action==="showDocumentText"){setShowDocumentText(value==="true");return}
  if(action==="headerFromTop"||action==="footerFromBottom"){const which=action==="headerFromTop"?"header":"footer";const element=editor.current?.querySelector(which)as HTMLElement|null;if(!element)return;element.style[which==="header"?"marginTop":"marginBottom"]=`${Number(value)}cm`;changed();setHfRev(rev=>rev+1);return}
  if(action==="close")closeHeaderFooter()};
 const hfMenu=(id:"header"|"footer"|"pageNumber",label:string)=><InsertMenu option={{id,label,icon:id,kind:"button",menu:true}} preview={submitted} icon={HF_ICONS[id]} onValueCommand={onValueCommand}/>;
 const headerFooterToolsGroups=hfKind?<HeaderFooterToolsGroups key={hfRev} kind={hfKind} showDocumentText={showDocumentText} headerFromTop={hfOffsetCm("header")} footerFromBottom={hfOffsetCm("footer")} hasFileName={Boolean(original.source?.fileName)} menus={{header:hfMenu("header","Header"),footer:hfMenu("footer","Footer"),pageNumber:hfMenu("pageNumber","Page Number")}} on={onHeaderFooterTool}/>:null;
 return <section ref={viewport} className={`word-window relative flex min-h-0 flex-col overflow-hidden ${fullHeight?"h-full":submitPortalId?"":"h-[85dvh]"} ${view.mode==="reading"?"fixed inset-0 z-50":""}`}>{finalSubmitting&&<div role="status" aria-live="assertive" className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-4"><div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-2xl"><span className="mx-auto flex h-16 w-16 animate-pulse items-center justify-center rounded-full bg-cyan-100 text-3xl" aria-hidden>⏳</span><h2 className="mt-5 text-2xl font-black text-slate-900">Submitting your test…</h2><p className="mt-3 leading-7 text-slate-600">Please don&apos;t close this page or click Submit again. This can take a few moments -- your document is safe.</p></div></div>}<header className={`shrink-0 border-b bg-white ${ribbonCollapsed?"word-ribbon-collapsed":""}`}><WordTitleBar canEdit={!submitted} canUndo={isWordCommandEnabled(capabilities,"undo")} canRedo={isWordCommandEnabled(capabilities,"redo")} onSave={()=>{void saveNow()}} onUndo={()=>run("undo")} onRedo={()=>run("redo")} ribbonCollapsed={ribbonCollapsed} onToggleRibbon={()=>setRibbonCollapsed(value=>!value)}/><WordEditorRibbon showUnavailable={showUnavailableTools} customPanels={typeof window==="undefined"?undefined:tab==="Page Layout"?{"Page Layout":<PageLayoutGroups key={pageRev} state={pageLayoutState()} on={onPageLayout}/>}:tab==="View"?{View:<ViewGroups active={id=>active(id,view)} enabled={id=>isWordCommandEnabled(capabilities,({zoom:"zoom100",pageWidth:"twoPages"}as Record<string,string>)[id]??id)} run={run}/>}:undefined} capabilities={capabilities} activeTab={tab} onTabChange={value=>{setHeaderFooterToolsSelected(false);setTableToolsTab(null);setTab(value)}} activeOption={id=>id==="formatPainter"?paintMode!=="off":active(id,view)} onCommand={runCommand} currentFontFamily={currentFont} currentFontSize={currentFontSize} onFontChange={font=>withCells(()=>applyFontFamily(font))} onFontSizeChange={size=>withCells(()=>exec("fontSize",String(Math.max(1,Math.min(7,Math.round(size/10))))))} onColorChange={(id,color)=>{if(id==="fontColor")withCells(()=>exec("foreColor",color==="automatic"?"#000000":color));else if(id==="highlightColor"){lastHighlight.current=color;withCells(()=>exec("backColor",color))}else if(id==="shading"){const blocks=selectedBlocks();for(const block of blocks){block.style.backgroundColor=color==="transparent"?"":color;setBlockShadingPattern(block,null)}if(blocks.length)changed()}else if(id==="pageColor"){if(color==="transparent")pageStyle("backgroundColor","");else applyPageColor(color)}else run(id)}} onUnderlineChange={(action,value)=>withCells(()=>underline(action,value))} onValueCommand={onValueCommand} extraTabs={[...(hfKind?[{id:"hf-design",label:"Design",contextLabel:"Header & Footer Tools",groups:headerFooterToolsGroups}]:[]),...(insideTable&&!submitted?tableToolsTabs:[])]} activeExtraTab={headerFooterToolsSelected?"hf-design":insideTable?tableToolsTab:null} onExtraTabSelect={id=>{if(id==="hf-design")setHeaderFooterToolsSelected(true);else{setHeaderFooterToolsSelected(false);setTableToolsTab(id)}}}/>{questionBar}{message&&<p aria-live="polite" className="border-t bg-cyan-50 px-4 py-1 text-xs font-bold text-cyan-950">{message}</p>}</header>
 <div ref={scrollRef} className="word-workspace" onScroll={()=>chromeRef.current()}><div className="flex min-h-full gap-3 px-3 pb-6 pt-0 sm:px-6">{view.documentMap&&<aside aria-label="Document map" className="w-48 shrink-0 rounded-xl bg-white p-3 text-xs shadow"><strong>Document map</strong>{original.paragraphs.map(p=><a key={p.id} href={`#${p.id}`} className="mt-2 block truncate">{matterText(p)}</a>)}</aside>}{view.thumbnails&&<aside aria-label="Thumbnails" className="w-36 shrink-0 overflow-y-auto rounded-xl bg-white p-2 shadow"><strong className="mb-2 block px-1 text-xs">Thumbnails</strong>{thumbnails.map((group,index)=><button key={group.id} type="button" onClick={()=>document.getElementById(group.targetId)?.scrollIntoView({block:"start",behavior:"smooth"})} aria-label={`Page ${index+1}`} className="word-thumbnail-page mb-2 block w-full" style={{aspectRatio:"210 / 297"}}><ThumbnailPreview nodes={group.nodes}/></button>)}</aside>}{showOriginal&&<aside aria-label="Original matter" className="w-72 shrink-0 overflow-auto rounded-xl bg-cyan-50 p-4 text-sm shadow"><strong>Immutable original matter</strong>{original.paragraphs.map(p=><p key={p.id} className="mt-2">{matterText(p)}</p>)}</aside>}<div className={`relative mx-auto ${view.mode==="web"?"w-full":""} ${view.gridlines?"bg-[linear-gradient(#cbd5e1_1px,transparent_1px),linear-gradient(90deg,#cbd5e1_1px,transparent_1px)] bg-[size:20px_20px]":""}`}>{view.ruler&&<div className="word-ruler-row"><div className="flex" style={{zoom:`${view.zoom}%`}}><span aria-hidden style={{width:18,flex:"none"}}/><WordRuler metrics={metrics} indent={indent} editable={!submitted&&isWordCommandEnabled(capabilities,"increaseIndent")} zoom={view.zoom} onIndent={applyRulerIndent} tabStops={Boolean(insideHeaderFooter)}/></div></div>}<div className="word-page-frame mt-1">{view.ruler&&<div aria-hidden style={{zoom:`${view.zoom}%`,flex:"none"}}><WordVerticalRuler height={metrics.height} marginTop={metrics.marginTop} marginBottom={metrics.marginBottom} sheets={metrics.sheets} sheetHeight={metrics.sheetHeight} step={metrics.step}/></div>}<div ref={editor} onDoubleClick={headerFooterDoubleClick} role="textbox" aria-multiline="true" aria-label="Working Document Matter editor" contentEditable={!submitted&&view.mode!=="reading"} suppressContentEditableWarning spellCheck onInput={()=>{typingEdit.current=true;changed()}} onKeyDown={event=>{if((event.key==="Backspace"||event.key==="Delete")&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!submitted&&deleteBesidePageSplit(event.key==="Delete")){event.preventDefault();typingEdit.current=true;changed();return}if(event.key==="Tab"&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!submitted&&(changeListLevel(event.shiftKey?-1:1)||tableTab(event.shiftKey)||headerFooterTab(event.shiftKey)||(!event.shiftKey&&insertTabCharacter()))){event.preventDefault();return}if((event.key==="Backspace"||event.key==="Delete")&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.shiftKey&&!submitted&&headerFooterDelete(event.key==="Delete")){event.preventDefault();return}if(!event.ctrlKey&&!event.metaKey&&!event.altKey&&(event.key.length===1||event.key==='Backspace'||event.key==='Delete'||event.key==='Enter'))dropFindSelection();/* Moving or changing the selection with the keyboard ends a Find In selection, as in Word (a click already did): formatting chosen next went to the old found text instead of the new selection. */if(/^(Arrow(Left|Right|Up|Down)|Home|End|PageUp|PageDown)$/.test(event.key)||((event.ctrlKey||event.metaKey)&&(event.key==='a'||event.key==='A')))dropFindSelection();if(cellSelection.current.length&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&(event.key.length===1||event.key==='Backspace'||event.key==='Delete'||event.key==='Enter'))setCellSelection([]);handleRandKey(event)}} onMouseDown={event=>{if(tableMode!=="off"&&!submitted){tableModeMouseDown(event);return}if(!submitted&&view.mode!=="reading"&&event.detail<2){const area=(event.target as Element).closest("header,footer");if(area?hfMode.current!==area.tagName.toLowerCase():hfMode.current){event.preventDefault();return}const placeholder=(event.target as Element).closest("[data-placeholder]");if(placeholder&&event.detail<2){event.preventDefault();const range=document.createRange();range.selectNode(placeholder);getSelection()?.removeAllRanges();getSelection()?.addRange(range);return}}if(cellSelection.current.length){setCellSelection([]);setMessage("")}dropFindSelection();if(!startCellDrag(event))handleEditorMouseDown(event)}} onFocus={()=>paintHighlight("word-kept-selection",[])} onBlur={()=>{const kept=savedRange.current;if(kept&&!kept.collapsed&&editor.current?.contains(kept.startContainer))paintHighlight("word-kept-selection",[kept.cloneRange()])}} onMouseMove={hoverTableZones} onMouseUp={event=>{endCellDrag();if(event.detail===3)window.setTimeout(selectWholeSplitParagraph,0);if(tableMode!=="off"&&!submitted)tableModeMouseUp(event)}} className={`word-document-page min-h-[70dvh] w-[794px] max-w-none shrink-0 bg-white p-8 text-slate-950 outline-none sm:p-24 ${view.formattingMarks?"show-formatting-marks":""} ${view.mode==="draft"?"shadow-none":""} ${paintMode!=="off"?"cursor-format-painter":""} ${showGridlines?"word-show-gridlines":""} ${tableMode!=="off"?`word-table-mode-${tableMode}`:""}`} style={{zoom:`${view.zoom}%`}}>{original.paragraphs.map(paragraph=>paragraph.type==="table"?<table id={paragraph.id} key={paragraph.id} data-block-type="table" className="my-3 w-full border-collapse"><tbody>{paragraph.rows.map((row,rowIndex)=><tr key={rowIndex}>{row.map((cell,cellIndex)=><td key={cellIndex} contentEditable={!submitted&&view.mode!=="reading"} suppressContentEditableWarning className="border p-2" style={{fontFamily:paragraph.cellFonts?.[rowIndex]?.[cellIndex]?`"${paragraph.cellFonts[rowIndex][cellIndex]}"`:undefined,fontSize:paragraph.cellSizes?.[rowIndex]?.[cellIndex]?`${paragraph.cellSizes[rowIndex][cellIndex]}pt`:undefined}}>{cell}</td>)}</tr>)}</tbody></table>:paragraph.type==="list-item"?<li id={paragraph.id} key={paragraph.id} data-list-group={paragraph.listGroup??""}>{paragraph.runs.map((run,index)=><Run key={index} run={run}/>)}</li>:<p id={paragraph.id} key={paragraph.id} data-paragraph-number={paragraph.paragraphNumber??undefined} style={{textAlign:paragraph.alignment,marginLeft:`${paragraph.leftIndent}in`,marginRight:`${paragraph.rightIndent}in`,lineHeight:paragraph.lineSpacing,marginTop:`${paragraph.spaceBefore}pt`,marginBottom:`${paragraph.spaceAfter}pt`,backgroundColor:paragraph.shading?`#${paragraph.shading}`:undefined}}>{paragraph.runs.map((run,index)=><Run key={index} run={run}/>)}</p>)}</div><WatermarkLayer editor={editor}/></div></div></div></div>
<ConfirmDialog open={confirmSubmitOpen} title="Submit your test?" message={submitConfirmMessage} confirmLabel="Yes, submit" cancelLabel="Not yet" onCancel={()=>setConfirmSubmitOpen(false)} onConfirm={()=>{setConfirmSubmitOpen(false);void submitNow(false)}}/>
 <ConfirmDialog open={submitProblem!==null} title="Could not submit" message={submitProblem} confirmLabel="OK" cancelLabel={null} tone="primary" onCancel={()=>setSubmitProblem(null)} onConfirm={()=>setSubmitProblem(null)}/>
 <WordStatusBar page={stats.page} pages={stats.pages} words={stats.words} language={documentLanguage} mode={view.mode} onMode={viewMode} zoom={view.zoom} onZoom={value=>applyZoom(String(value))} status={submitPortalId&&status!=="Ready"?status:undefined} actions={hideSubmit||submitSlot||submitPortalId?undefined:<>{staleDeploy&&<button type="button" onClick={()=>window.location.reload()} className="word-statusbar-button word-statusbar-refresh">Refresh page</button>}<button type="button" disabled={submitted} onClick={submit} className="word-statusbar-button" title={`Autosave: ${status}`}>{submitLabel}</button></>}/>
 <input ref={imageInput} className="sr-only" tabIndex={-1} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={event=>uploadImage(event.target.files?.[0]??null)}/>{submitSlot&&!hideSubmit?createPortal(<>{staleDeploy&&<button type="button" onClick={()=>window.location.reload()} className="rounded-xl bg-amber-500 px-3 py-2 text-xs font-black text-slate-950 outline-none hover:bg-amber-400 focus-visible:ring-2 focus-visible:ring-white">Refresh page</button>}<button type="button" disabled={submitted} onClick={submit} className="rounded-xl bg-red-600 px-4 py-2 text-sm font-black text-white outline-none hover:bg-red-500 focus-visible:ring-2 focus-visible:ring-white disabled:bg-slate-500">{submitLabel}</button></>,submitSlot):null}{dialog&&<CommandDialog dialog={dialog} onPageSetup={applyPageSetup} onPageBorder={applyPageBorder} onClose={()=>setDialog(null)} onOpenCustomTable={()=>setDialog({kind:"insertTableCustom"})} onInsertTable={(rows,cols,layout,columnWidthCm)=>insertTableWithSize(rows,cols,layout,null,columnWidthCm)} onSymbol={insertSymbol} onMargins={applyMargins} onWatermark={applyWatermark} onPageColor={applyPageColor} onColumns={applyColumns} onPageSize={applyPageSize} onTableEdit={runTableEdit} onLineSpacingOptions={applyLineSpacingOptions} onFindNext={runFindNext} onReplaceOne={runReplaceOne} onReplaceAll={runReplaceAll} onHighlightAll={highlightAll} onSelectAll={selectAllMatches} onClearHighlight={clearFindHighlights} onGoTo={goToTarget} onZoom={applyZoom} onSort={applySort} onPageNumber={applyPageNumber} onRemovePageNumbers={removePageNumbers} onFont={applyFontDialog} onParagraph={applyParagraphDialog} onHeaderFooterPick={applyHeaderFooterStyle} onHeaderFooterEdit={editHeaderFooter} onHeaderFooterRemove={removeHeaderFooter} onHeaderFooterSave={saveCustomHeaderFooterStyle} onPageNumberFormat={applyPageNumberFormat} onDateTime={insertDateTime} onHyperlink={(address,text)=>{setDialog(null);focusKeepingSelection();const selected=getSelection()?.toString()??"";if(selected&&selected===text){/* As in Word: the selected text becomes the link and keeps its own formatting. */exec("createLink",address);const link=getSelection()?.anchorNode?.parentElement?.closest("a");if(link)link.setAttribute("rel","noopener noreferrer")}else insertSafe(`<a href="${escapeHtml(address)}" rel="noopener noreferrer">${escapeHtml(text)}</a>`)}} onBookmark={name=>{setDialog(null);focusKeepingSelection();/* As in Word 2013 (13 Dec 2026): a bookmark on selected text marks that text and keeps it; before, the text was replaced by a 🔖 sign. With nothing selected the 🔖 sign is still inserted. */const selection=getSelection();const range=selection&&selection.rangeCount?selection.getRangeAt(0):null;if(range&&!range.collapsed&&range.toString().trim()&&editor.current?.contains(range.commonAncestorContainer)){const span=document.createElement("span");span.id=`bookmark-${name}`;span.dataset.bookmark=name;span.appendChild(range.extractContents());range.insertNode(span);selection!.removeAllRanges();const after=document.createRange();after.selectNodeContents(span);selection!.addRange(after);changed();return}insertSafe(`<span id="bookmark-${escapeHtml(name)}" data-bookmark="${escapeHtml(name)}">🔖</span>`)}} onTableDialog={onTableDialog} onParagraphBorders={applyParagraphBorders} onDropCap={applyDropCap} onHorizontalLine={formatHorizontalLine} onTabs={applyTabs} onOpenTabs={openTabs}/>}</section>;
}

function active(id:string,view:ViewState){return(id==="ruler"&&view.ruler)||(id==="gridlines"&&view.gridlines)||(id==="documentMap"&&view.documentMap)||(id==="thumbnails"&&view.thumbnails)||(["formattingMarks","viewFormattingMarks"].includes(id)&&view.formattingMarks)||(id==="statusBar"&&view.statusBar)||(id==="printLayout"&&view.mode==="print")||(id==="fullScreenReading"&&view.mode==="reading")||(id==="webLayout"&&view.mode==="web")||(id==="outlineView"&&view.mode==="outline")||(id==="draftView"&&view.mode==="draft")}
// The word around a collapsed cursor, as Word's Font dialog uses it.
function wordRangeAt(range:Range){const node=range.startContainer;if(node.nodeType!==Node.TEXT_NODE)return null;const text=node.textContent??"";let start=range.startOffset,end=range.startOffset;while(start>0&&/[\p{L}\p{N}'’-]/u.test(text[start-1]))start--;while(end<text.length&&/[\p{L}\p{N}'’-]/u.test(text[end]))end++;if(start===end)return null;const word=document.createRange();word.setStart(node,start);word.setEnd(node,end);return word}
const TABLE_DIALOG_KINDS=new Set(["pageSetup","tableProperties","splitCells","tableOptions","tableSort","convertToText","convertTextToTable","tableFormula","deleteCells","bordersShading","insertCells","paragraphBorders"]);
function CommandDialog({dialog,onPageSetup,onPageBorder,onClose,onOpenCustomTable,onInsertTable,onSymbol,onMargins,onWatermark,onPageColor,onColumns,onPageSize,onTableEdit,onLineSpacingOptions,onFindNext,onReplaceOne,onReplaceAll,onHighlightAll,onSelectAll,onClearHighlight,onGoTo,onZoom,onSort,onPageNumber,onRemovePageNumbers,onFont,onParagraph,onHeaderFooterPick,onHeaderFooterEdit,onHeaderFooterRemove,onHeaderFooterSave,onDropCap,onHorizontalLine,onTabs,onOpenTabs,onPageNumberFormat,onDateTime,onHyperlink,onBookmark,onTableDialog,onParagraphBorders}:{dialog:DialogState;onHorizontalLine:(values:HorizontalLineValues)=>void;onTabs:(stops:TabStop[],defaultStop:number)=>void;onOpenTabs:()=>void;onParagraphBorders:(values:BordersShadingValues)=>void;onTableDialog:(kind:string,result:unknown,keepOpen?:boolean)=>void;onPageSetup:(values:PageSetupValues)=>void;onPageBorder:(values:BordersShadingValues)=>void;onPageNumberFormat:(values:PageNumberFormatValues)=>void;onDateTime:(text:string)=>void;onHyperlink:(address:string,text:string)=>void;onBookmark:(name:string)=>void;onClose:()=>void;onOpenCustomTable:()=>void;onInsertTable:(rows:number,cols:number,layout?:string,columnWidthCm?:number|null)=>void;onSymbol:(value:string)=>void;onMargins:(top:string,right:string,bottom:string,left:string)=>void;onWatermark:(values:WatermarkValues,keepOpen:boolean)=>void;onPageColor:(value:string)=>void;onColumns:(value:string)=>void;onPageSize:(value:string)=>void;onTableEdit:(action:string)=>void;onLineSpacingOptions:(before:string,after:string,specialIndentMode:string,specialIndentAmount:string)=>void;onFindNext:(needle:string,options:FindEngineOptions,scope:"selection"|"document")=>string;onReplaceOne:(needle:string,replacement:string,options:FindEngineOptions,scope:"selection"|"document")=>string;onReplaceAll:(needle:string,replacement:string,options:FindEngineOptions,scope:"selection"|"document")=>string;onHighlightAll:(needle:string,options:FindEngineOptions,scope:"selection"|"document")=>string;onSelectAll:(needle:string,options:FindEngineOptions,scope:"selection"|"document")=>string;onClearHighlight:()=>void;onGoTo:(kind:string,value:string)=>void;onZoom:(value:string)=>void;onSort:(value:string)=>void;onPageNumber:(position:string,alignment:string,style:string,format:string,startAt:string)=>void;onRemovePageNumbers:()=>void;onFont:(values:Extract<DialogState,{kind:"font"}>)=>void;onParagraph:(values:Extract<DialogState,{kind:"paragraph"}>)=>void;onHeaderFooterPick:(which:"header"|"footer",innerHtml:string)=>void;onHeaderFooterEdit:(which:"header"|"footer")=>void;onHeaderFooterRemove:(which:"header"|"footer")=>void;onHeaderFooterSave:(which:"header"|"footer")=>void;onDropCap:(mode:string,fontFamily:string,lines:string,distance:string)=>void}){
 if(typeof document==="undefined")return null;
 // Real Word dialogs are movable by holding their title bar. Every dialog
 // here shares this one drag handle instead of each Form implementing its
 // own, so dragging works the same way everywhere -- offset resets to
 // centered each time a *new* dialog opens, since CommandDialog remounts
 // fresh whenever `dialog` changes.
 const[offset,setOffset]=useState({x:0,y:0});
 const drag=useRef<{startX:number;startY:number;originX:number;originY:number}|null>(null);
 const startDrag=(event:MouseEvent<HTMLDivElement>)=>{
  event.preventDefault();
  drag.current={startX:event.clientX,startY:event.clientY,originX:offset.x,originY:offset.y};
  const onMove=(moveEvent:globalThis.MouseEvent)=>{if(!drag.current)return;setOffset({x:drag.current.originX+(moveEvent.clientX-drag.current.startX),y:drag.current.originY+(moveEvent.clientY-drag.current.startY)})};
  const onUp=()=>{drag.current=null;window.removeEventListener("mousemove",onMove);window.removeEventListener("mouseup",onUp)};
  window.addEventListener("mousemove",onMove);
  window.addEventListener("mouseup",onUp);
 };
 const escape=(event:KeyboardEvent<HTMLDivElement>)=>{if(event.key==="Escape")onClose()};
 const word13=dialog.kind==="hyperlink"||dialog.kind==="bookmark"||dialog.kind==="findReplace"||dialog.kind==="font"||dialog.kind==="paragraph"||dialog.kind==="symbol"||dialog.kind==="insertTableCustom"||dialog.kind==="dropCapOptions"||dialog.kind==="horizontalLine"||dialog.kind==="tabs"||dialog.kind==="watermark"||dialog.kind==="pageNumberFormat"||dialog.kind==="dateTime"||TABLE_DIALOG_KINDS.has(dialog.kind);
 const word13Title=({hyperlink:"Insert Hyperlink",bookmark:"Bookmark",findReplace:"Find and Replace",font:"Font",paragraph:"Paragraph",symbol:"Symbol",insertTableCustom:"Insert Table",dropCapOptions:"Drop Cap",horizontalLine:"Format Horizontal Line",tabs:"Tabs",watermark:"Printed Watermark",pageNumberFormat:"Page Number Format",dateTime:"Date and Time",tableProperties:"Table Properties",splitCells:"Split Cells",tableOptions:"Table Options",tableSort:"Sort",convertToText:"Convert Table To Text",convertTextToTable:"Convert Text to Table",tableFormula:"Formula",deleteCells:"Delete Cells",bordersShading:"Borders and Shading",insertCells:"Insert Cells",pageSetup:"Page Setup"}as Record<string,string>)[dialog.kind];
 if(word13)return createPortal(<div role="presentation" className={`fixed inset-0 z-[60] flex items-center justify-center p-2 ${dialog.kind==="findReplace"?"pointer-events-none":"bg-slate-950/30"}`} onMouseDown={dialog.kind==="findReplace"?undefined:onClose}>
  <div role="dialog" aria-modal={dialog.kind!=="findReplace"} aria-label={word13Title} className="pointer-events-auto max-h-full overflow-visible" style={{transform:`translate(${offset.x}px,${offset.y}px)`}} onMouseDown={event=>event.stopPropagation()} onKeyDown={escape}>
   <Word13Chrome.Provider value={{onClose,startDrag}}>
    {dialog.kind==="findReplace"&&<FindReplaceDialog2013 dialog={dialog} onFindNext={onFindNext} onReplaceOne={onReplaceOne} onReplaceAll={onReplaceAll} onHighlightAll={onHighlightAll} onSelectAll={onSelectAll} onClearHighlight={onClearHighlight} onGoTo={onGoTo}/>}
    {dialog.kind==="font"&&<FontDialog2013 values={dialog} onSubmit={values=>onFont({...values,kind:"font"})}/>}
    {dialog.kind==="paragraph"&&<ParagraphDialog2013 values={dialog} onSubmit={values=>onParagraph({...values,kind:"paragraph"})} onTabs={values=>{onParagraph({...values,kind:"paragraph"});onOpenTabs()}}/>}
    {dialog.kind==="insertTableCustom"&&<InsertTableDialog2013 onSubmit={onInsertTable}/>}
    {dialog.kind==="symbol"&&<SymbolDialog2013 subsets={SYMBOL_SUBSETS} symbolsIn={symbolsInSubset} specials={SPECIAL_CHARACTERS} recent={recentSymbols()} onInsert={onSymbol}/>}
    {dialog.kind==="watermark"&&<WatermarkDialog2013 values={dialog.values} onSubmit={onWatermark}/>}
    {dialog.kind==="horizontalLine"&&<HorizontalLineDialog2013 values={dialog.values} onSubmit={onHorizontalLine}/>}
    {dialog.kind==="tabs"&&<TabsDialog2013 values={{stops:dialog.stops,defaultStop:dialog.defaultStop}} onSubmit={values=>onTabs(values.stops,values.defaultStop)}/>}
    {dialog.kind==="dropCapOptions"&&<DropCapDialog2013 values={dialog} onSubmit={values=>onDropCap(values.position,values.fontFamily,values.lines,values.distance)}/>}
    {dialog.kind==="pageNumberFormat"&&<PageNumberFormatDialog2013 values={dialog} formats={WORD_PAGE_NUMBER_FORMATS} onSubmit={onPageNumberFormat}/>}
    {dialog.kind==="hyperlink"&&<InsertHyperlinkDialog2013 text={dialog.text} onSubmit={onHyperlink}/>}{dialog.kind==="bookmark"&&<BookmarkDialog2013 names={dialog.names} onAdd={onBookmark}/>}{dialog.kind==="dateTime"&&<DateTimeDialog2013 formats={language=>dateTimeFormats(new Date(),language)} codes={language=>dateTimeFormatCodes(new Date(),language)} languages={DATE_LANGUAGES} onSubmit={onDateTime}/>}
    {dialog.kind==="tableProperties"&&<TablePropertiesDialog2013 values={dialog.values} initialTab={dialog.tab} onSubmit={values=>onTableDialog("tableProperties",values)}
      renderOptions={close=><TableOptionsDialog2013 values={dialog.options} onSubmit={values=>{onTableDialog("tableOptions",values,true);close()}}/>}
      renderBordersShading={close=><BordersShadingDialog2013 initial={dialog.borders} widths={BORDER_WIDTHS} onSubmit={values=>{onTableDialog("bordersShading",values,true);close()}}/>}
      renderCellOptions={close=><CellOptionsDialog2013 values={dialog.cellOptions} onSubmit={values=>{onTableDialog("cellOptions",values,true);close()}}/>}/>}
    {dialog.kind==="splitCells"&&<SplitCellsDialog2013 canMerge={dialog.canMerge} onSubmit={(columns,rows,mergeFirst)=>onTableDialog("splitCells",{columns,rows,mergeFirst})}/>}
    {dialog.kind==="insertCells"&&<InsertCellsDialog2013 onSubmit={choice=>onTableDialog("insertCells",choice)}/>}
    {dialog.kind==="pageSetup"&&<PageSetupDialog2013 values={dialog.values} initialTab={dialog.tab} onSubmit={onPageSetup} renderBorders={close=><BordersShadingDialog2013 initial={dialog.borders} initialTab="page" widths={BORDER_WIDTHS} onSubmit={values=>{onPageBorder(values);close()}}/>}/>}
    {dialog.kind==="tableOptions"&&<TableOptionsDialog2013 values={dialog.values} onSubmit={values=>onTableDialog("tableOptions",values)}/>}
    {dialog.kind==="tableSort"&&<SortDialog2013 columns={dialog.columns} headerNames={dialog.headerNames} numericColumns={dialog.numericColumns} onSubmit={values=>onTableDialog("tableSort",values)}/>}
    {dialog.kind==="convertToText"&&<ConvertToTextDialog2013 onSubmit={separator=>onTableDialog("convertToText",separator)}/>}
    {dialog.kind==="convertTextToTable"&&<ConvertTextToTableDialog2013 rows={dialog.rows} guessColumns={separator=>separator==="\n"?1:Math.max(1,...dialog.texts.map(text=>text.split(separator).length))} onSubmit={(separator,columns,layout)=>onTableDialog("convertTextToTable",{separator,columns,layout})}/>}
    {dialog.kind==="tableFormula"&&<FormulaDialog2013 initial={dialog.initial} onSubmit={(formula,format)=>onTableDialog("tableFormula",{formula,format})}/>}
    {dialog.kind==="deleteCells"&&<DeleteCellsDialog2013 onSubmit={choice=>onTableDialog("deleteCells",choice)}/>}
    {dialog.kind==="bordersShading"&&<BordersShadingDialog2013 initial={dialog.initial} initialTab={dialog.tab} widths={BORDER_WIDTHS} onSubmit={values=>onTableDialog("bordersShading",values)}/>}
    {dialog.kind==="paragraphBorders"&&<BordersShadingDialog2013 mode="paragraph" initial={dialog.initial} initialTab={dialog.tab} widths={BORDER_WIDTHS} onSubmit={onParagraphBorders}/>}
   </Word13Chrome.Provider>
  </div></div>,document.body);
 return createPortal(<div role="presentation" className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={onClose}><div role="dialog" aria-modal="true" className={`w-full rounded-2xl bg-white p-5 shadow-2xl ${dialog.kind==="headerFooterGallery"?"max-w-lg":dialog.kind==="pageNumber"?"max-w-md":"max-w-sm"}`} style={{transform:`translate(${offset.x}px,${offset.y}px)`}} onMouseDown={event=>event.stopPropagation()} onKeyDown={escape}>
  <div className="-mx-5 -mt-5 mb-3 flex cursor-move items-center justify-center rounded-t-2xl bg-slate-100 py-1.5" title="Drag to move" onMouseDown={startDrag}><span aria-hidden className="h-1 w-10 rounded-full bg-slate-300"/></div>
  {dialog.kind==="insertTable"&&<TableSizePicker onPick={onInsertTable} onCustom={onOpenCustomTable}/>}
  {dialog.kind==="margins"&&<MarginsForm dialog={dialog} onSubmit={onMargins}/>}
  
  {dialog.kind==="lineSpacingOptions"&&<LineSpacingOptionsForm dialog={dialog} onSubmit={onLineSpacingOptions}/>}
  {dialog.kind==="pageColor"&&<ColorForm label="Page color" initial={dialog.value} onSubmit={onPageColor}/>}
  {dialog.kind==="columns"&&<ChoiceForm label="Columns" options={["1","2","3","4","5","6"]} initial={dialog.value} onSubmit={onColumns}/>}
  {dialog.kind==="pageSize"&&<ChoiceForm label="Page size" options={["Letter","Legal","Statement","Executive","A4","A5","B5"]} initial={dialog.value} onSubmit={onPageSize}/>}
  {dialog.kind==="tableEdit"&&<TableEditForm onPick={onTableEdit}/>}
  {dialog.kind==="zoom"&&<ZoomForm dialog={dialog} onSubmit={onZoom}/>}
  {dialog.kind==="sort"&&<ChoiceForm label="Sort" options={["Ascending","Descending"]} initial={dialog.value} onSubmit={onSort}/>}
  {dialog.kind==="pageNumber"&&<PageNumberForm dialog={dialog} onSubmit={onPageNumber} onRemove={onRemovePageNumbers}/>}
  {dialog.kind==="headerFooterGallery"&&<HeaderFooterGalleryForm dialog={dialog} onPick={onHeaderFooterPick} onEdit={onHeaderFooterEdit} onRemove={onHeaderFooterRemove} onSave={onHeaderFooterSave}/>}
  <button type="button" onMouseDown={event=>event.preventDefault()} onClick={onClose} className="mt-4 w-full rounded-lg bg-slate-100 px-4 py-2 text-sm font-bold">Close</button>
 </div></div>,document.body);
}
function PageNumberForm({dialog,onSubmit,onRemove}:{dialog:{position:string;alignment:string;style:string;format:string;startAt:string};onSubmit:(position:string,alignment:string,style:string,format:string,startAt:string)=>void;onRemove:()=>void}){
 const[position,setPosition]=useState(dialog.position),[alignment,setAlignment]=useState(dialog.alignment),[style,setStyle]=useState(dialog.style),[format,setFormat]=useState(dialog.format),[startAt,setStartAt]=useState(dialog.startAt);
 return <div>
  <h3 className="font-black">Page Number</h3>
  <label className="mt-3 block text-xs font-bold">Position<div className="mt-1 flex flex-wrap gap-2">{[["top","Top of Page"],["bottom","Bottom of Page"],["current","Current Position"]].map(([value,label])=><button key={value} type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>setPosition(value)} className={`rounded-lg border px-3 py-2 text-sm font-bold ${position===value?"border-blue-700 bg-blue-50 text-blue-800":"border-slate-200"}`}>{label}</button>)}</div></label>
  <label className="mt-3 block text-xs font-bold">Style<div className="mt-1 grid grid-cols-3 gap-2">{PAGE_NUMBER_STYLES.map(item=><button key={item.id} type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>setStyle(item.id)} className={`rounded-lg border p-2 text-center ${style===item.id?"border-blue-700 bg-blue-50":"border-slate-200"}`}><span className="block text-xs font-bold">{item.label}</span><span className="mt-1 block rounded border border-dashed p-1 text-[11px] text-slate-500">{pageNumberText(item.id,format,startAt)}</span></button>)}</div></label>
  <label className="mt-3 block text-xs font-bold">Alignment<div className="mt-1 flex flex-wrap gap-2">{["left","center","right"].map(option=><button key={option} type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>setAlignment(option)} className={`rounded-lg border px-3 py-2 text-sm font-bold capitalize ${alignment===option?"border-blue-700 bg-blue-50 text-blue-800":"border-slate-200"}`}>{option}</button>)}</div></label>
  <div className="mt-4 border-t pt-3"><p className="text-xs font-black uppercase tracking-wide text-slate-500">Format Page Numbers</p>
   <div className="mt-2 grid grid-cols-2 gap-3">
    <label className="text-xs font-bold">Number format<select className="input mt-1" value={format} onChange={event=>setFormat(event.target.value)}>{PAGE_NUMBER_FORMATS.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
    <label className="text-xs font-bold">Start at<input className="input mt-1" type="number" min="1" max="9999" value={startAt} onChange={event=>setStartAt(event.target.value)}/></label>
   </div>
  </div>
  <div className="mt-4 flex flex-wrap gap-2">
   <button type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>onSubmit(position,alignment,style,format,startAt)} className="flex-1 rounded-lg bg-blue-700 px-4 py-2 text-sm font-black text-white">Insert</button>
   <button type="button" onMouseDown={event=>event.preventDefault()} onClick={onRemove} className="rounded-lg border border-red-300 px-4 py-2 text-sm font-black text-red-700 hover:bg-red-50">Remove Page Numbers</button>
  </div>
 </div>;
}
function HeaderFooterGalleryForm({dialog,onPick,onEdit,onRemove,onSave}:{dialog:{which:"header"|"footer";hasExisting:boolean;customStyles:{name:string;preview:string;html:string}[]};onPick:(which:"header"|"footer",innerHtml:string)=>void;onEdit:(which:"header"|"footer")=>void;onRemove:(which:"header"|"footer")=>void;onSave:(which:"header"|"footer")=>void}){
 const label=dialog.which==="header"?"Header":"Footer";
 return <div>
  <h3 className="font-black">{label}</h3>
  <p className="mt-1 text-xs font-black uppercase tracking-wide text-slate-500">Built-In</p>
  <div className="mt-2 grid gap-2">{HEADER_FOOTER_STYLES.map(item=><button key={item.name} type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>onPick(dialog.which,item.content)} className="rounded-lg border border-slate-200 p-3 text-left hover:bg-cyan-50"><span className="block text-xs font-black text-blue-800">{item.name}</span><span className="mt-2 block rounded border border-dashed border-slate-300 p-2 text-xs text-slate-500">{item.preview}</span></button>)}</div>
  {dialog.customStyles.length>0&&<><p className="mt-4 text-xs font-black uppercase tracking-wide text-slate-500">Custom</p><div className="mt-2 grid gap-2">{dialog.customStyles.map(item=><button key={item.name} type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>onPick(dialog.which,item.html)} className="rounded-lg border border-slate-200 p-3 text-left hover:bg-cyan-50"><span className="block text-xs font-black text-blue-800">{item.name}</span><span className="mt-2 block rounded border border-dashed border-slate-300 p-2 text-xs text-slate-500">{item.preview||"(no preview)"}</span></button>)}</div></>}
  <div className="mt-4 flex flex-col gap-1 border-t pt-3">
   <button type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>onEdit(dialog.which)} className="rounded-lg px-3 py-2 text-left text-sm font-bold hover:bg-cyan-50">Edit {label}</button>
   {dialog.hasExisting&&<button type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>onRemove(dialog.which)} className="rounded-lg px-3 py-2 text-left text-sm font-bold text-red-700 hover:bg-red-50">Remove {label}</button>}
   {dialog.hasExisting&&<button type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>onSave(dialog.which)} className="rounded-lg px-3 py-2 text-left text-sm font-bold hover:bg-cyan-50">Save Selection to {label} Gallery…</button>}
  </div>
 </div>;
}
const DIALOG_UNDERLINE_STYLES=["single","double","thick","dotted","dashed","dot-dash","dot-dot-dash","wavy","words-only"] as const;
// A text effect is on when the NEAREST layer around the text that sets it says so: unticking Emboss, Small caps ... in
// the Font dialog marks the new layer "false" over a layer that is still "true" (30 Nov 2026).
function effectOn(element:Element|null|undefined,attr:string){const node=element?.closest(`[data-${attr}]`);return node?.getAttribute(`data-${attr}`)==="true"}
// The look each effect gives, and how it is undone. Emboss and Outline also set the text colour (grey / transparent);
// with the effect gone the text gets its chosen colour back, or the normal text colour.
const TEXT_EFFECTS:{key:"emboss"|"outline"|"smallCaps"|"allCaps"|"hidden";attr:string;off:(span:HTMLElement,color:string)=>void}[]=[
 {key:"emboss",attr:"emboss",off:(span,color)=>{span.style.textShadow="none";span.style.color=color}},
 {key:"outline",attr:"outline",off:(span,color)=>{span.style.setProperty("-webkit-text-stroke","0");span.style.color=color}},
 {key:"smallCaps",attr:"small-caps",off:span=>{span.style.fontVariant="normal"}},
 {key:"allCaps",attr:"all-caps",off:span=>{span.style.textTransform="none"}},
 {key:"hidden",attr:"hidden",off:span=>{span.style.opacity="1"}},
];
function turnOffEffects(target:HTMLElement,values:{emboss:boolean;outline:boolean;smallCaps:boolean;allCaps:boolean;hidden:boolean;color?:string}){
 const chosen=values.color&&!/^#(808080|000000)?$/i.test(values.color)?values.color:"#020618";
 for(const effect of TEXT_EFFECTS){
  if(values[effect.key])continue;
  for(const inner of [...target.querySelectorAll<HTMLElement>(`[data-${effect.attr}="true"]`)]){inner.removeAttribute(`data-${effect.attr}`);effect.off(inner,"");if(effect.key==="emboss"||effect.key==="outline")inner.style.removeProperty("color");if(inner.getAttribute("style")==="")inner.removeAttribute("style")}
  if(effectOn(target.parentElement,effect.attr)){target.setAttribute(`data-${effect.attr}`,"false");effect.off(target,chosen)}
  else if(target.getAttribute(`data-${effect.attr}`)==="true"){target.removeAttribute(`data-${effect.attr}`);effect.off(target,chosen)}
 }
}
function underlineDialogLabel(style:string){return({none:"(none)",single:"Single",double:"Double",thick:"Thick",dotted:"Dotted",dashed:"Dashed","dot-dash":"Dot-dash","dot-dot-dash":"Dot-dot-dash",wavy:"Wavy","words-only":"Words only"}as Record<string,string>)[style]??style}
// Matches the ribbon's own underline gallery (same line-sample markup and
// .word-underline-gallery/.word-underline-sample CSS) instead of a plain
// text <select> -- real Word shows the actual line style, not just its
// name, and now every style the schema supports (not just a subset) is
// selectable here.
function UnderlineStyleField({value,onChange}:{value:string;onChange:(value:string)=>void}){
 const[open,setOpen]=useState(false);
 return <div className="relative">
  <span className="text-xs font-bold">Underline style</span>
  <button type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>setOpen(current=>!current)} className="input mt-1 flex w-full items-center justify-between text-left text-sm" aria-haspopup="listbox" aria-expanded={open}>
   <span>{underlineDialogLabel(value)}</span><span aria-hidden>▾</span>
  </button>
  {open&&<div role="listbox" aria-label="Underline style" className="word-underline-gallery">
   {DIALOG_UNDERLINE_STYLES.map(style=><button key={style} type="button" role="option" aria-selected={value===style} className="word-underline-sample" data-underline-sample={style} onMouseDown={event=>event.preventDefault()} onClick={()=>{onChange(style);setOpen(false)}}><span aria-hidden/></button>)}
   <button type="button" role="option" aria-selected={value==="none"} className="word-underline-text-command" onMouseDown={event=>event.preventDefault()} onClick={()=>{onChange("none");setOpen(false)}}>None</button>
  </div>}
 </div>;
}
function TableSizePicker({onPick,onCustom}:{onPick:(rows:number,cols:number)=>void;onCustom:()=>void}){const[hover,setHover]=useState({rows:2,cols:2});return <div><h3 className="font-black">Insert table</h3><div className="mt-3 grid grid-cols-6 gap-1" onMouseLeave={()=>setHover({rows:2,cols:2})}>{Array.from({length:6},(_,rowIndex)=>Array.from({length:6},(_,colIndex)=><button key={`${rowIndex}-${colIndex}`} type="button" onMouseDown={event=>event.preventDefault()} onMouseEnter={()=>setHover({rows:rowIndex+1,cols:colIndex+1})} onClick={()=>onPick(rowIndex+1,colIndex+1)} className={`h-6 w-6 border ${rowIndex<hover.rows&&colIndex<hover.cols?"bg-cyan-500":"bg-slate-100"}`}/>))}</div><p className="mt-2 text-xs font-bold text-slate-500">{hover.rows} × {hover.cols} table</p><button type="button" onMouseDown={event=>event.preventDefault()} onClick={onCustom} className="mt-3 w-full rounded-lg border px-4 py-2 text-left text-sm font-bold hover:bg-cyan-50">Insert Table…</button></div>}
function MarginsForm({dialog,onSubmit}:{dialog:{top:string;right:string;bottom:string;left:string};onSubmit:(top:string,right:string,bottom:string,left:string)=>void}){const[top,setTop]=useState(dialog.top),[right,setRight]=useState(dialog.right),[bottom,setBottom]=useState(dialog.bottom),[left,setLeft]=useState(dialog.left);return <div><h3 className="font-black">Margins (mm)</h3><div className="mt-3 grid grid-cols-2 gap-3"><label className="text-xs font-bold">Top<input className="input mt-1" type="number" min="5" max="50" value={top} onChange={event=>setTop(event.target.value)}/></label><label className="text-xs font-bold">Right<input className="input mt-1" type="number" min="5" max="50" value={right} onChange={event=>setRight(event.target.value)}/></label><label className="text-xs font-bold">Bottom<input className="input mt-1" type="number" min="5" max="50" value={bottom} onChange={event=>setBottom(event.target.value)}/></label><label className="text-xs font-bold">Left<input className="input mt-1" type="number" min="5" max="50" value={left} onChange={event=>setLeft(event.target.value)}/></label></div><button type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>onSubmit(top,right,bottom,left)} className="mt-4 w-full rounded-lg bg-blue-700 px-4 py-2 text-sm font-black text-white">Apply</button></div>}
function TextForm({label,initial,onSubmit}:{label:string;initial:string;onSubmit:(value:string)=>void}){const[value,setValue]=useState(initial);return <div><h3 className="font-black">{label}</h3><input className="input mt-3 w-full" value={value} maxLength={40} onChange={event=>setValue(event.target.value)}/><button type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>onSubmit(value)} className="mt-4 w-full rounded-lg bg-blue-700 px-4 py-2 text-sm font-black text-white">Apply</button></div>}
// Page Color as a dialog: Word's palette (Theme Colors, Standard Colors, No Color, More Colors).
function ColorForm({label,onSubmit}:{label:string;initial?:string;onSubmit:(value:string)=>void}){return <div><h3 className="font-black">{label}</h3><div className="mt-3"><WordPalette noneLabel="No Color" close={()=>{}} onPick={hex=>onSubmit(hex?`#${hex.toLowerCase()}`:"")}/></div></div>}
function ChoiceForm({label,options,initial,onSubmit}:{label:string;options:string[];initial:string;onSubmit:(value:string)=>void}){const[value,setValue]=useState(initial);return <div><h3 className="font-black">{label}</h3><div className="mt-3 flex gap-2">{options.map(option=><button key={option} type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>setValue(option)} className={`rounded-lg border px-4 py-2 text-sm font-bold ${value===option?"border-blue-700 bg-blue-50 text-blue-800":"border-slate-200"}`}>{option}</button>)}</div><button type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>onSubmit(value)} className="mt-4 w-full rounded-lg bg-blue-700 px-4 py-2 text-sm font-black text-white">Apply</button></div>}
function LineSpacingOptionsForm({dialog,onSubmit}:{dialog:{before:string;after:string;specialIndentMode:string;specialIndentAmount:string};onSubmit:(before:string,after:string,specialIndentMode:string,specialIndentAmount:string)=>void}){const[before,setBefore]=useState(dialog.before),[after,setAfter]=useState(dialog.after),[specialIndentMode,setSpecialIndentMode]=useState(dialog.specialIndentMode),[specialIndentAmount,setSpecialIndentAmount]=useState(dialog.specialIndentAmount);return <div><h3 className="font-black">Indents and Spacing</h3><div className="mt-3 grid grid-cols-2 gap-3"><label className="text-xs font-bold">Space before (pt)<input className="input mt-1" type="number" min="0" max="500" value={before} onChange={event=>setBefore(event.target.value)}/></label><label className="text-xs font-bold">Space after (pt)<input className="input mt-1" type="number" min="0" max="500" value={after} onChange={event=>setAfter(event.target.value)}/></label></div><div className="mt-3 grid grid-cols-2 gap-3"><label className="text-xs font-bold">Special indent<select className="input mt-1" value={specialIndentMode} onChange={event=>setSpecialIndentMode(event.target.value)}><option value="none">(none)</option><option value="firstLine">First line</option><option value="hanging">Hanging</option></select></label><label className="text-xs font-bold">By (inches)<input className="input mt-1" type="number" min="0" max="5" step="0.1" disabled={specialIndentMode==="none"} value={specialIndentAmount} onChange={event=>setSpecialIndentAmount(event.target.value)}/></label></div><button type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>onSubmit(before,after,specialIndentMode,specialIndentAmount)} className="mt-4 w-full rounded-lg bg-blue-700 px-4 py-2 text-sm font-black text-white">Apply</button></div>}
const ZOOM_PRESETS=["200","150","100","75","50"];
function ZoomForm({dialog,onSubmit}:{dialog:{value:string};onSubmit:(value:string)=>void}){const[value,setValue]=useState(dialog.value);return <div><h3 className="font-black">Zoom</h3><div className="mt-3 flex flex-wrap gap-2">{ZOOM_PRESETS.map(preset=><button key={preset} type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>setValue(preset)} className={`rounded-lg border px-3 py-2 text-sm font-bold ${value===preset?"border-blue-700 bg-blue-50 text-blue-800":"border-slate-200"}`}>{preset}%</button>)}</div><label className="mt-4 block text-xs font-bold">Percent (10–500)<input className="input mt-1 w-full" type="number" min="10" max="500" value={value} onChange={event=>setValue(event.target.value)}/></label><button type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>onSubmit(value)} className="mt-4 w-full rounded-lg bg-blue-700 px-4 py-2 text-sm font-black text-white">OK</button></div>}
function TableEditForm({onPick}:{onPick:(action:string)=>void}){const actions:[string,string][]=[["add-row-above","Insert row above"],["add-row-below","Insert row below"],["remove-row","Delete row"],["add-column-left","Insert column left"],["add-column-right","Insert column right"],["remove-column","Delete column"]];return <div><h3 className="font-black">Table rows and columns</h3><div className="mt-3 grid gap-2">{actions.map(([action,label])=><button key={action} type="button" onMouseDown={event=>event.preventDefault()} onClick={()=>onPick(action)} className="rounded-lg border px-4 py-2 text-left text-sm font-bold hover:bg-cyan-50">{label}</button>)}</div></div>}
function ThumbnailPreview({nodes}:{nodes:HTMLElement[]}){const attach=(container:HTMLDivElement|null)=>{if(container){container.replaceChildren(...nodes.map(node=>node.cloneNode(true)as HTMLElement))}};return <div className="word-thumbnail-page-inner" style={{width:794,transform:"scale(0.145)"}} ref={attach}/>}
function matterText(paragraph:MatterParagraph){return paragraph.type==="table"?paragraph.rows.flat().join(" "):paragraph.runs.map(run=>run.text).join("")}
// Double strikethrough is drawn as the editor draws it (a double line-through, marked data-double-strike), so it is
// read back as doubleStrike, not as a plain strikethrough.
function Run({run}:{run:Extract<WorkingMatterSnapshot["paragraphs"][number],{type:"paragraph"|"list-item"}>["runs"][number]}){return <span data-double-strike={run.doubleStrike?"true":undefined} style={{fontWeight:run.bold?700:undefined,fontStyle:run.italic?"italic":undefined,textDecoration:[run.underline?"underline":"",run.strike||run.doubleStrike?"line-through":""].filter(Boolean).join(" ")||undefined,textDecorationStyle:run.doubleStrike?"double":undefined,fontFamily:run.fontFamily?cssFontFamily(run.fontFamily):undefined,fontSize:run.fontSize?`${run.fontSize}pt`:undefined,color:run.color?`#${run.color}`:undefined,backgroundColor:run.highlight?`#${run.highlight}`:undefined}}>{run.text}</span>}

function toSnapshot(editor:HTMLDivElement){const elements=expandListElements([...editor.children]).slice(0,1000);const blocks=elements.map((element,index)=>canonicalizeBlockMeasurements(enrichBlock(makeStructuredBlock(element,`block-${index}`),element)));return{schemaVersion:"2",blocks:blocks.length?blocks:[canonicalizeBlockMeasurements(enrichBlock(emptyBlock(),editor))],pageLayout:{padding:editor.dataset.margins||editor.style.padding||null,gutter:editor.dataset.gutter?`${editor.dataset.gutter}mm`:null,gutterPosition:editor.dataset.gutter?(editor.dataset.gutterPosition==="top"?"top":"left"):null,maxWidth:editor.style.maxWidth||null,aspectRatio:editor.style.aspectRatio||null,columnCount:editor.style.columnCount||null,backgroundColor:approvedCssColor(editor.style.backgroundColor),border:pageBorderText(editor),...(editor.dataset.viewMode?{view:readViewSettings(editor)}:{}),watermark:(editor.dataset.watermark??"").slice(0,40)||null,...(editor.dataset.watermark?{watermarkFont:(editor.dataset.watermarkFont||"Calibri").slice(0,60),watermarkSize:editor.dataset.watermarkSize||"auto",watermarkColor:editor.dataset.watermarkColor||"C0C0C0",watermarkSemitransparent:editor.dataset.watermarkSemitransparent==="false"?"false":"true",watermarkLayout:editor.dataset.watermarkLayout==="horizontal"?"horizontal":"diagonal"}:{}),...(editor.dataset.defaultTabStop?{defaultTabStop:`${editor.dataset.defaultTabStop}cm`}:{})},operations:(editor.dataset.operations??"").split(",").filter(Boolean).slice(0,256),savedAt:new Date().toISOString()}}
function canonicalizeBlockMeasurements<T extends{attrs:Record<string,unknown>}>(block:T){const attrs={...block.attrs};for(const key of["marginLeft","marginRight","marginTop","marginBottom"]as const)if(key in attrs){const value=canonicalWordMeasurement(attrs[key],"length");if(value)attrs[key]=value;else delete attrs[key]}if("lineHeight"in attrs){const lineHeight=canonicalWordMeasurement(attrs.lineHeight,"lineHeight");if(lineHeight)attrs.lineHeight=lineHeight;else delete attrs.lineHeight}return{...block,attrs}}
// The Font dialog shows the formatting of the selected text. A selection made
// with the keyboard, Select All or a script starts on an element (the
// paragraph itself), whose own style is the paragraph default -- the dialog
// then showed "Automatic"/dark text for red text and, on OK, applied that.
// Reading the first selected text node instead gives the text's real format.
function firstSelectedText(range:Range):Text|null{
 const root=range.commonAncestorContainer;
 if(root.nodeType===3)return root as Text;
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:node=>range.intersectsNode(node)&&(node.textContent??"").trim()?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});
 return walker.nextNode() as Text|null;
}
// makeBlock already reads double strikethrough from every ancestor (the Font
// dialog puts it on an OUTER span, around the span that carries the font);
// re-deriving it here from the text's immediate parent alone silently turned it
// off in the saved document, so a Model Answer's "double strikethrough" question
// was never detected.
// Subscript / superscript of a run: vertical-align is not inherited, so text in <i> or <b> inside <sub> read
// as "baseline" and lost its subscript when saved (italic or bold applied after subscript).
// The ribbon writes <sub>/<sup>, which the page's base CSS draws with vertical-align: baseline (and a
// position shift), so the element itself counts too -- otherwise no subscript was ever saved.
// The font size a subscript / superscript run really has (Word keeps it: "12" in C12 set to 15 pt stays 15 pt). The
// browser draws <sub>/<sup> smaller ("font-size: smaller"), so reading the computed size there saved 11.5 for 15 and
// cost students the marks (Word Hindi Test 6, Q9; 21 Nov 2026). An explicit size set inside the sub/sup still wins.
function runFontSize(from:HTMLElement,block:Element,style:CSSStyleDeclaration){for(let at:Element|null=from;at&&at!==block;at=at.parentElement){if((at as HTMLElement).style?.fontSize||at.getAttribute("size"))return style.fontSize;if(at.tagName==="SUB"||at.tagName==="SUP"||["sub","super"].includes((at as HTMLElement).style?.verticalAlign??"")){const outer=at.parentElement;return outer?getComputedStyle(outer).fontSize:style.fontSize}}return style.fontSize}
function nearestVerticalAlign(from:Element,block:Element){for(let at:Element|null=from;at&&at!==block;at=at.parentElement){if(at.tagName==="SUB")return "sub";if(at.tagName==="SUP")return "super";const value=getComputedStyle(at).verticalAlign;if(value==="sub"||value==="super")return value}return "baseline"}
function enrichBlock(block:ReturnType<typeof makeBlock>,element:Element){const nodes=runTextNodes(element);const runs=block.runs.map((run,index)=>{const parent=nodes[index]?.parentElement;const link=parent?.closest("a"),bookmark=parent?.closest("[data-bookmark]"),field=parent?.closest("[data-field]");return{...run,doubleStrike:"doubleStrike"in run&&typeof run.doubleStrike==="boolean"?run.doubleStrike:Boolean(parent&&getComputedStyle(parent).textDecorationStyle==="double"),href:"href"in run?run.href:link?.getAttribute("href")??null,bookmark:"bookmark"in run?run.bookmark:bookmark?.getAttribute("data-bookmark")??null,field:"field"in run?run.field:field?.getAttribute("data-field")??null}});const source=block.attrs as Record<string,unknown>;const common=["marginLeft","marginRight","lineHeight","marginTop","marginBottom","border","backgroundColor","hyphens","padding"];const attrs:Record<string,unknown>={};if(block.type==="table"){for(const [key,value] of Object.entries(source))if(value!=null&&!common.includes(key))attrs[key]=value}else if(block.type==="image"){const image=element.querySelector("img");attrs.src=source.src;attrs.alt=source.alt??"";attrs.width=image?.naturalWidth||image?.width||1;attrs.height=image?.naturalHeight||image?.height||1;attrs.localAsset=element.hasAttribute("data-local-asset")}else if(block.type==="page-break"||block.type==="section-break")attrs.kind=block.type==="section-break"?"section-next-page":element.nextElementSibling?.textContent?.trim()?"page":"blank-page";else if(block.type!=="horizontal-rule"){for(const key of common)if(source[key]!=null)attrs[key]=source[key];// First-line / hanging indent (Paragraph dialog, ruler): it was set on the page but left out here, so it was never saved.
if((block.type==="paragraph"||block.type==="list-item")&&source.specialIndentMode){attrs.specialIndentMode=source.specialIndentMode;attrs.specialIndentAmount=source.specialIndentAmount??null}if(block.type==="paragraph"||block.type==="list-item"){if(block.type==="paragraph")attrs.lineNumbers=element.classList.contains("editor-line-numbers");if((element as HTMLElement).dataset.tabStops)attrs.tabStops=(element as HTMLElement).dataset.tabStops;if(typeof source.shadingPattern==="string")attrs.shadingPattern=source.shadingPattern;if(block.type==="paragraph"&&(element as HTMLElement).dataset.horizontalLine==="true"&&element.querySelector("[data-hl-bar]"))Object.assign(attrs,horizontalLineAttrs(readHorizontalLine(element as HTMLElement)));const dropCapNode=element.querySelector("[data-drop-cap]");if(block.type==="paragraph"||dropCapNode)attrs.dropCap=Boolean(dropCapNode);if(dropCapNode){const html=element as HTMLElement;if(html.dataset.dropCapLines)attrs.dropCapLines=Number(html.dataset.dropCapLines);if(html.dataset.dropCapDistance)attrs.dropCapDistance=Number(html.dataset.dropCapDistance);if(html.dataset.dropCapMargin==="true")attrs.dropCapMargin=true}}if(block.type==="list-item"){
  // This ran AFTER editorBlockAttrs (via makeStructuredBlock) had already
  // set attrs.listStyle correctly from element.dataset.listStyle -- the
  // one place applyListStyle (the Numbering ribbon dropdown's handler)
  // actually writes the chosen style, covering all 7 ORDERED_LIST_STYLES.
  // This unconditionally OVERWROTE that with its own, much narrower
  // check: only "upper-roman" was ever recognized (by testing the
  // enclosing <ol>'s CSS list-style-type, which applyListStyle never
  // sets -- only the older, unrelated multilevelList/romanNumbering
  // ribbon actions do), and every other style -- decimal-paren,
  // upper-alpha, lower-alpha-paren, lower-alpha, lower-roman, and even
  // upper-roman applied through the Numbering dropdown -- silently
  // collapsed to "decimal" or "bullet". Reproduced live: choosing
  // "I. II. III." (upper-roman) from the Numbering dropdown set
  // data-list-style="upper-roman" in the DOM immediately, survived
  // toSnapshot() correctly on inspection, yet the grading criterion this
  // question saved recorded "decimal" -- because enrichBlock ran right
  // after and clobbered it. Now prefers the explicit dataset value (on
  // the item itself, or its enclosing list) and only falls back to the
  // old CSS-based guess when neither is set, for lists built by that
  // older code path.
  const list=element.closest("ol,ul")as HTMLElement|null;
  const explicit=(element as HTMLElement).dataset.listStyle??list?.dataset.listStyle;
  attrs.listStyle=explicit??(list?.style.listStyleType==="upper-roman"?"upper-roman":list?"decimal":"bullet");
  // Multilevel List: each item's level (1-9), as Word keeps it per paragraph.
  if(String(attrs.listStyle).startsWith("multilevel-")){const level=(element as HTMLElement).dataset.listLevel??"";attrs.listLevel=/^[1-9]$/.test(level)?level:"1"}
 }}return{...block,runs,attrs}}
function makeBlock(element:Element,id:string){const type=element.getAttribute("data-block-type")||(/^(LI)$/i.test(element.tagName)?"list-item":/^(TABLE)$/i.test(element.tagName)?"table":/^(FIGURE)$/i.test(element.tagName)?"image":/^(HR)$/i.test(element.tagName)?"page-break":"paragraph");const html=element instanceof HTMLElement?element:null;const alignment=html&&["left","center","right","justify"].includes(html.style.textAlign)?html.style.textAlign:"left";const attrs:Record<string,unknown>={};if(type==="table"){Object.assign(attrs,readTableAttrs(element as HTMLTableElement))}if(type==="image"){const img=element.querySelector("img");attrs.src=img?.getAttribute("src")??null;attrs.alt=(img?.getAttribute("alt")??"").slice(0,200)}const original=originalMeasurements(html);for(const key of["marginLeft","marginRight","lineHeight","marginTop","marginBottom","border","backgroundColor","hyphens"]as const){const current=html?.style[key];if(current)(attrs as Record<string,unknown>)[key]=measurementUnchanged(key,current,original[key])?original[key]:current}if(html?.dataset.borderKind)attrs.border=html.dataset.borderKind;if((type==="paragraph"||type==="list-item")&&html?.dataset.specialIndentMode){attrs.specialIndentMode=html.dataset.specialIndentMode;attrs.specialIndentAmount=html.dataset.specialIndentAmount??null}const runs=[];let zoneAt=0;const zoned=type==="header"||type==="footer";for(const node of runTextNodes(element)){const own=node.parentElement;if(!own)continue;const zone=zoned?headerFooterZone(own,element):0;const tabs=zone>zoneAt?"\t".repeat(zone-zoneAt):"";if(zone>zoneAt)zoneAt=zone;// A page number is read with its own shown format: the field takes its look from the text around it
// (.word-field { font: inherit; color: inherit }, the grey edit shading is a background image), and Bold /
// Italic / colour / font given to the selected page number are set on the field itself (formatSelectedFields).
// It used to be read from its parent -- from when it was drawn as a cyan bold chip -- so a bold page number was
// saved as not bold (Hindi Word Test 5 Q7, 22 Nov 2026).
const chip=own.closest('[data-field^="page-number"]');const parent=(chip??own) as HTMLElement;const style=getComputedStyle(parent),decoration=style.textDecoration,decorationStyle=style.textDecorationStyle,vertical=nearestVerticalAlign(parent,element),underlineNode=parent.closest("[data-underline-style]")as HTMLElement|null,doubleStrikeNode=parent.closest('[data-double-strike="true"]'),inherited=inheritedTextDecoration(node,element),underline=decoration.includes("underline")||Boolean(underlineNode)||inherited.underline,doubleStrike=Boolean(doubleStrikeNode)||decoration.includes("line-through")&&decorationStyle==="double"||inherited.doubleStrike,charScaleNode=parent.closest("[data-char-scale]")as HTMLElement|null,charSpacingNode=parent.closest("[data-char-spacing]")as HTMLElement|null,charPositionNode=parent.closest("[data-char-position]")as HTMLElement|null,kerningNode=parent.closest("[data-kerning-enabled]")as HTMLElement|null,outlineNode=(parent.closest("[data-outline]")as HTMLElement|null)?.dataset.outline==="true"?parent.closest("[data-outline]")as HTMLElement:null;runs.push({text:(tabs+(node.textContent??"")).slice(0,200000),bold:Number(style.fontWeight)>=600,italic:style.fontStyle==="italic",underline,underlineStyle:underline?underlineNode?.dataset.underlineStyle??"single":null,underlineColor:underlineNode?.dataset.underlineColor?.replace("#","").toUpperCase()??null,underlineThickness:underlineNode?.dataset.underlineThickness?Number(underlineNode.dataset.underlineThickness):underlineNode?.dataset.underlineStyle==="thick"?3:null,underlineWordsOnly:underlineNode?.dataset.underlineWordsOnly==="true"||underlineNode?.dataset.underlineStyle==="words-only",strike:(decoration.includes("line-through")||inherited.strike)&&!doubleStrike,doubleStrike,superscript:vertical==="super",subscript:vertical==="sub",smallCaps:effectOn(parent,'small-caps'),allCaps:effectOn(parent,'all-caps'),hidden:effectOn(parent,'hidden'),outline:Boolean(outlineNode),emboss:effectOn(parent,'emboss'),...textEffectRunAttrs(own),...(textBorderOf(own)?{textBorder:textBorderOf(own)}:{}),fontFamily:approvedFont(style.fontFamily),fontSize:approvedSize(vertical==="baseline"?style.fontSize:runFontSize(parent,element,style)),color:outlineNode?approvedColor(getComputedStyle(outlineNode).webkitTextStrokeColor):approvedColor(style.color),highlight:(/^T[DH]$/.test(parent.tagName)?null:approvedColor(style.backgroundColor))??approvedColor(inheritedHighlight(node,element)??""),charScale:charScaleNode?Number(charScaleNode.dataset.charScale):null,charSpacing:charSpacingNode?Number(charSpacingNode.dataset.charSpacing):null,charPosition:charPositionNode?Number(charPositionNode.dataset.charPosition):null,kerningEnabled:Boolean(kerningNode),kerningMin:kerningNode?.dataset.kerningMin?Number(kerningNode.dataset.kerningMin):null,href:own.closest("a")?.getAttribute("href")??null,bookmark:own.closest("[data-bookmark]")?.getAttribute("data-bookmark")??null,field:own.closest("[data-field]")?.getAttribute("data-field")??null})}// Links, bookmarks and fields are read here, not afterwards by position: same-format pieces are
 // merged below, so a later "Nth text node = Nth run" lookup put a field on the wrong run.
 // Empty text pieces (left by formatting an empty line, e.g. a bold header before typing)
 // are not runs: they shifted run numbering, so "the header's first run" was "" not the text.
 const textRuns=type==="table"?runs:mergeSameRuns(runs.filter(run=>run.text!==""));return{id,type,alignment,runs:textRuns.length?textRuns:runs.length?[runs[0]]:[emptyRun()],attrs}}
function renderSnapshot(editor:HTMLDivElement|null,snapshot:ReturnType<typeof toSnapshot>){if(!editor)return;
 // toSnapshot() stamps editor.dataset.operations (the running list of
 // capability-gated commands the student has used) into every snapshot,
 // but until now nothing ever restored it back onto the editor element
 // when a snapshot was loaded -- so a page reload silently reset it to
 // empty. That's invisible during normal editing, but it broke the
 // post-deadline "submission must match the last valid autosave" check
 // (submit_word_efficiency_document, migration 202609071537): reloading
 // after the deadline, then clicking Submit with ZERO further edits,
 // still failed every time, because the freshly-computed toSnapshot()
 // now carried operations:[] while the stored autosave it was compared
 // against carried the real, non-empty list -- an un-satisfiable
 // mismatch, reproduced live. Restoring it here keeps toSnapshot() truly
 // idempotent across a render/reload round trip.
 editor.dataset.operations=(snapshot.operations??[]).join(",");
 editor.replaceChildren(...snapshot.blocks.map(block=>{const element=document.createElement(block.type==="list-item"?"li":block.type==="page-break"?"hr":block.type==="table"?"table":block.type==="image"?"figure":"p");element.id=block.id;const html=element as HTMLElement;
 // The initial JSX render (original.paragraphs.map(...)) sets textAlign
 // straight from paragraph.alignment, so a document whose Working Matter
 // is genuinely justified (this test's is -- confirmed via the admin
 // editor's own "JUSTIFY" paragraph preview) shows correctly aligned text
 // on first load. But renderSnapshot -- the path used every time a saved
 // document is loaded back in (after any save+reload, not just once) --
 // never read block.alignment at all, so every paragraph silently fell
 // back to the browser's own default ("left") the moment a document was
 // saved once and reopened. Reproduced live: comparing two consecutive
 // Model Answer questions' generated grading criteria showed EVERY
 // paragraph's alignment flagged as "changed to left", including ones
 // neither question touched -- the tell that "before" (still justified,
 // read from the pristine mount) and "after" (already collapsed to left
 // by this gap) genuinely differed for reasons unrelated to either
 // question's own edits, contaminating both with spurious criteria and
 // visibly un-justifying the whole document after the first save.
 if(block.alignment&&["left","center","right","justify"].includes(block.alignment))html.style.textAlign=block.alignment;
 const measurements:Record<string,unknown>={};for(const key of["marginLeft","marginRight","lineHeight","marginTop","marginBottom"]as const)if(block.attrs[key]!=null){const value=String(block.attrs[key]);html.style[key]=value;measurements[key]=block.attrs[key]}html.dataset.originalMeasurements=JSON.stringify(measurements);/* Borders and Shading > Options > From text (13 Dec 2026) */if(typeof block.attrs.padding==="string")html.style.padding=block.attrs.padding;if(typeof block.attrs.tabStops==="string")html.dataset.tabStops=block.attrs.tabStops;if(typeof block.attrs.border==="string"){applyBorderStyle(html,block.attrs.border);if(isBorderSideKind(block.attrs.border)||PARAGRAPH_SHADOW.test(block.attrs.border))html.dataset.borderKind=block.attrs.border}/* Paragraph shading (HOME > Shading) and hyphenation are saved but were not put back when an attempt reopened, so the next autosave dropped them (and their marks). */if(typeof block.attrs.backgroundColor==="string")html.style.backgroundColor=block.attrs.backgroundColor;if(typeof block.attrs.shadingPattern==="string")setBlockShadingPattern(html,block.attrs.shadingPattern);if(typeof block.attrs.hyphens==="string")html.style.hyphens=block.attrs.hyphens;if(block.type==="list-item"&&typeof block.attrs.listLevel==="string"&&/^[1-9]$/.test(block.attrs.listLevel))html.dataset.listLevel=block.attrs.listLevel;if((block.type==="paragraph"||block.type==="list-item")&&block.attrs.specialIndentMode&&block.attrs.specialIndentMode!=="none"){html.dataset.specialIndentMode=String(block.attrs.specialIndentMode);if(block.attrs.specialIndentAmount){html.dataset.specialIndentAmount=String(block.attrs.specialIndentAmount);html.style.textIndent=block.attrs.specialIndentMode==="hanging"?`-${block.attrs.specialIndentAmount}`:String(block.attrs.specialIndentAmount)}}if(block.type==="table"&&Array.isArray(block.attrs.rows)){renderTableAttrs(element as HTMLTableElement,block.attrs)}else if(block.type==="image"&&typeof block.attrs.src==="string"&&safeImageSource(block.attrs.src)){const img=element.appendChild(document.createElement("img"));img.src=block.attrs.src;img.alt=String(block.attrs.alt??"");img.style.maxWidth="320px";img.style.maxHeight="320px";img.style.width="auto";img.style.height="auto"}else for(const run of block.runs){const span=document.createElement("span");span.style.fontWeight=run.bold?"700":"";span.style.fontStyle=run.italic?"italic":"";span.style.verticalAlign=run.superscript?"super":run.subscript?"sub":"";if(run.fontFamily)span.style.fontFamily=cssFontFamily(run.fontFamily);if(run.fontSize)span.style.fontSize=`${run.fontSize}pt`;if(run.color)span.style.color=`#${run.color}`;if(run.highlight)span.style.backgroundColor=run.highlight.startsWith("#")?run.highlight:`#${run.highlight}`;if(run.smallCaps){span.dataset.smallCaps="true";span.style.fontVariant="small-caps"}if(run.allCaps){span.dataset.allCaps="true";span.style.textTransform="uppercase"}if(run.hidden){span.dataset.hidden="true";span.style.opacity="0.4";span.style.textDecorationLine=[span.style.textDecorationLine,"underline"].filter(Boolean).join(" ");span.style.textDecorationStyle="dotted"}if(run.outline){span.dataset.outline="true";span.style.color="transparent";span.style.webkitTextStroke=`1px ${run.color?`#${run.color}`:"#000000"}`}if(run.emboss){span.dataset.emboss="true";span.style.color="#808080";span.style.textShadow="1px 1px 0 rgba(255,255,255,.85),-1px -1px 0 rgba(0,0,0,.55)"}{const effects=textEffectsFromRun(run as Record<string,unknown>);if(hasTextEffects(effects))applyTextEffects(span,effects)}{const border=(run as Record<string,unknown>).textBorder;if(isTextBorder(border))setTextBorder(span,border)}if(run.charScale&&run.charScale!==100){span.dataset.charScale=String(run.charScale);span.style.display="inline-block";span.style.transform=`scaleX(${run.charScale/100})`;span.style.transformOrigin="left"}if(run.charSpacing){span.dataset.charSpacing=String(run.charSpacing);span.style.letterSpacing=`${run.charSpacing}pt`}if(run.charPosition){span.dataset.charPosition=String(run.charPosition);span.style.position="relative";span.style.top=`${-run.charPosition}pt`}if(run.kerningEnabled){span.dataset.kerningEnabled="true";span.style.fontKerning="normal";if(run.kerningMin)span.dataset.kerningMin=String(run.kerningMin)}const decorations=[];if(run.underline)decorations.push("underline");if(run.strike||run.doubleStrike)decorations.push("line-through");if(decorations.length)span.style.textDecorationLine=[span.style.textDecorationLine,...decorations].filter(Boolean).join(" ");if(run.doubleStrike){span.dataset.doubleStrike="true";span.style.textDecorationStyle="double"}if(run.underline){const style=run.underlineStyle??"single";span.dataset.underlineStyle=style;span.dataset.underlineWordsOnly=String(run.underlineWordsOnly===true);if(run.underlineColor){span.dataset.underlineColor=`#${run.underlineColor}`;span.style.textDecorationColor=`#${run.underlineColor}`}if(run.underlineThickness){span.dataset.underlineThickness=String(run.underlineThickness);span.style.textDecorationThickness=`${run.underlineThickness}px`}if(!run.doubleStrike&&!run.hidden)span.style.textDecorationStyle=underlineCssStyle(style)}span.textContent=run.text;element.appendChild(span)}if(block.type==="paragraph"&&block.attrs.lineNumbers===true)html.classList.add("editor-line-numbers");if(block.type==="paragraph"){const ruled=parseHorizontalLineAttrs(block.attrs);if(ruled)applyHorizontalLine(html,ruled)}if(block.type==="paragraph"||block.type==="list-item"){if(block.attrs.dropCap===true){const lines=typeof block.attrs.dropCapLines==="number"?block.attrs.dropCapLines:3,distance=typeof block.attrs.dropCapDistance==="number"?block.attrs.dropCapDistance:0,margin=block.attrs.dropCapMargin===true;html.dataset.dropCapLines=String(lines);html.dataset.dropCapDistance=String(distance);if(margin)html.dataset.dropCapMargin="true";applyDropCapMarker(html,lines,distance,margin,savedDropCapLength(block.runs))}}return element}))}
// How many characters a saved drop cap holds. The capital is saved as the paragraph's first run (its size is the
// dropped size, unlike the text after it), so a dropped word ("Save") comes back whole, not as its first letter.
function savedDropCapLength(runs:{text:string;fontSize?:number|null}[]){const [cap,next]=runs;if(!cap||!next||/\s/.test(cap.text)||cap.fontSize==null||cap.fontSize===next.fontSize)return 1;return Math.max(1,[...cap.text].length)}
// The drop cap of a selection (Word: select the first letter, or the first word, then Drop Cap): the selected
// characters when the selection starts the paragraph, up to the end of the first word; else the first letter.
// As in Word: the cursor, or a selection of more than the first word (the whole paragraph), drops the first
// letter -- as the eye sees it, so Hindi "रा", not "र" with its vowel sign left behind. A selection of just the
// start of the first word (or all of it) drops what is selected. Before, selecting the paragraph dropped its whole
// first word ("राजस्थान", Hindi Word Test 11 Q12, 28 Nov 2026), which the question never asked for.
function dropCapSelectionLength(block:HTMLElement,range:Range|null,first:Text){const text=first.textContent??"",letter=firstLetterLength(text);if(!range||range.collapsed||!block.contains(range.startContainer))return letter;const before=document.createRange();before.setStart(block,0);before.setEnd(range.startContainer,range.startOffset);if(before.toString().trim())return letter;const selected=range.toString().replace(/^\s+/,"").replace(/\s+$/,"");if(/\s/.test(selected))return letter;const trimmed=text.replace(/^\s+/,""),leading=[...text].length-[...trimmed].length;const word=[...selected],firstWord=[...(trimmed.split(/\s/)[0]??"")];return Math.max(letter,leading+Math.min(word.length,firstWord.length))}
function firstLetterLength(text:string){const trimmed=text.replace(/^\s+/,""),leading=[...text].length-[...trimmed].length;try{const first=new Intl.Segmenter("hi",{granularity:"grapheme"}).segment(trimmed)[Symbol.iterator]().next().value as {segment:string}|undefined;if(first)return leading+Math.max(1,[...first.segment].length)}catch{/* no Intl.Segmenter: one character */}return leading+1}
// Sizes a drop cap to cover `lines` lines of its paragraph, as in Word: its letter reaches from the top of the first
// line to the baseline of the last. It used to be `lines`em tall with a .8 line height, while the paragraph's lines
// are 1.15 (or 1.5) of the text tall, so a 3-line drop cap covered only 2 lines (Hindi Word Test 11 Q12).
const DROP_CAP_LETTER_HEIGHT=0.72;
function sizeDropCap(cap:HTMLElement,block:HTMLElement,lines:number){const view=block.ownerDocument.defaultView;if(!view)return;const blockSize=Number.parseFloat(view.getComputedStyle(block).fontSize)||16;const textNode=textNodes(block).find(node=>!cap.contains(node)&&(node.textContent??"").trim());const textElement=textNode?.parentElement??block;const textSize=Number.parseFloat(view.getComputedStyle(textElement).fontSize)||blockSize;let pitch=0;if(textNode){const range=block.ownerDocument.createRange();range.selectNodeContents(textNode);const tops=[...new Set([...range.getClientRects()].map(rect=>Math.round(rect.top)))].sort((a,b)=>a-b);if(tops.length>1)pitch=(tops[tops.length-1]-tops[0])/(tops.length-1)}if(!(pitch>0)){const lineHeight=Number.parseFloat(view.getComputedStyle(textElement).lineHeight);pitch=Number.isFinite(lineHeight)&&lineHeight>0?lineHeight:textSize*1.15}const zoom=block.getBoundingClientRect().height/(block.offsetHeight||1)||1;pitch/=zoom;const capSize=((lines-1)*pitch+DROP_CAP_LETTER_HEIGHT*textSize)/DROP_CAP_LETTER_HEIGHT;cap.style.fontSize=`${(capSize/blockSize).toFixed(4)}em`;cap.style.lineHeight=(Math.max(1,lines*pitch-2)/capSize).toFixed(4)}// 2px short of the lines' height: a box that ends exactly at the next line pushed that line in too
function applyDropCapMarker(element:HTMLElement,lines=3,distance=0,margin=false,length=1){const first=element.querySelector("span");if(!first||!first.textContent)return;const characters=[...first.textContent],capCharacter=characters.slice(0,Math.max(1,length)).join("");if(!capCharacter)return;const rest=characters.slice(Math.max(1,length)).join("");const cap=document.createElement("span");cap.dataset.dropCap="true";cap.style.cssText=first.style.cssText;cap.style.float="left";cap.style.fontSize=`${lines}em`;cap.style.lineHeight=".8";cap.style.marginRight=`${distance}in`;if(margin){cap.dataset.dropCapMargin="true";cap.style.marginLeft=`-${lines*0.5+distance}in`}cap.textContent=capCharacter;if(rest)first.textContent=rest;else first.remove();element.insertBefore(cap,element.firstChild);if(element.isConnected)sizeDropCap(cap,element,lines);else requestAnimationFrame(()=>{if(element.isConnected)sizeDropCap(cap,element,lines)})}
// A table keeps the rows readTableAttrs read through its grid (a merged cell leaves "" in the slots it covers):
// editorBlockAttrs counts the <td>s of each <tr>, so after Merge Cells a row came out shorter than its cellFormats and
// every save and the submit were refused ("Invalid table cell formatting", Hindi Word Test 8 Q7, 26 Nov 2026).
function makeStructuredBlock(element:Element,id:string){const block=makeBlock(element,id),html=element as HTMLElement,type=editorBlockType(element);const gridRows=type==="table"&&Array.isArray(block.attrs.rows)?{rows:block.attrs.rows}:{};return{...block,type,attrs:{...block.attrs,...editorBlockAttrs(html,type),...gridRows}}}
// Puts a saved page layout back on the page (margins, gutter, size, orientation, columns, colour,
// border, watermark). Before this, a reloaded answer silently reverted to the default page.
// VIEW tab settings, saved with the answer (pageLayout.view) so a question can ask for them (migration 202611290070).
function readViewSettings(editor:HTMLElement){const d=editor.dataset;const mode=["print","reading","web","outline","draft"].includes(d.viewMode??"")?d.viewMode as "print"|"reading"|"web"|"outline"|"draft":"print";return{mode,ruler:d.viewRuler==="true",gridlines:d.viewGridlines==="true",navigationPane:d.viewNavigation==="true",zoom:Math.min(500,Math.max(10,Math.round(Number(d.viewZoom)||100)))}}
export function applySavedPageLayout(editor:HTMLDivElement,layout:Record<string,unknown>|null|undefined){if(!layout||typeof layout!=="object")return;{const view=layout.view as Record<string,unknown>|undefined;if(view&&typeof view==="object"){editor.dataset.viewMode=String(view.mode??"print");editor.dataset.viewRuler=String(view.ruler===true);editor.dataset.viewGridlines=String(view.gridlines===true);editor.dataset.viewNavigation=String(view.navigationPane===true);editor.dataset.viewZoom=String(Number(view.zoom)||100)}}const text=(key:string)=>typeof layout[key]==="string"?layout[key] as string:"";{const tabStop=Number.parseFloat(text("defaultTabStop"));if(tabStop>0)editor.dataset.defaultTabStop=String(tabStop);else delete editor.dataset.defaultTabStop}
 const margins=parsePadding(text("padding"));const gutterMm=Number.parseFloat(text("gutter"));const position=text("gutterPosition")==="top"?"top":"left";
 if(margins){editor.dataset.margins=text("padding");if(Number.isFinite(gutterMm)&&gutterMm>0){editor.dataset.gutter=String(gutterMm);editor.dataset.gutterPosition=position;editor.style.padding=renderedPadding(margins,gutterMm/10,position)}else editor.style.padding=text("padding")}
 if(text("maxWidth"))editor.style.maxWidth=text("maxWidth");if(text("aspectRatio"))editor.style.aspectRatio=text("aspectRatio");if(text("columnCount"))editor.style.columnCount=text("columnCount");
 if(text("backgroundColor"))editor.style.backgroundColor=text("backgroundColor").startsWith("#")?text("backgroundColor"):`#${text("backgroundColor")}`;if(text("border"))setPageBorder(editor,text("border"));if(text("watermark")){editor.setAttribute("data-watermark",text("watermark"));for(const [key,attr] of [["watermarkFont","data-watermark-font"],["watermarkSize","data-watermark-size"],["watermarkColor","data-watermark-color"],["watermarkSemitransparent","data-watermark-semitransparent"],["watermarkLayout","data-watermark-layout"]] as const)if(text(key))editor.setAttribute(attr,text(key))}}
type EditorState={html:string;attrs:string;caret:number[]|null};
// The page element's own page-setup state (its class and zoom belong to React / the view).
const PAGE_ATTRS=["style","data-margins","data-gutter","data-gutter-position","data-mirror-margins","data-page-border"];
const nodePath=(root:Node,node:Node|null,offset:number):number[]|null=>{const path=[offset];let current=node;while(current&&current!==root){const parent:Node|null=current.parentNode;if(!parent)return null;path.unshift([...parent.childNodes].indexOf(current as ChildNode));current=parent}return current===root?path:null};
// Page layout (paginatePages: block push margins, the sheet min-height) is left out of a history
// state: it changes on its own after every edit, and recording it made Undo step between
// layouts that look the same, so Undo seemed to do nothing. It is redone after a restore.
// Neighbouring pieces of text with exactly the same formatting are one run, as in Word. Formatting
// applied piece by piece (Find ^$ > Find In formats every letter) otherwise left one run per letter:
// 1,400+ runs in one paragraph, over the per-block limit, so the exam could not be submitted.
function mergeSameRuns<T extends { text: string }>(runs: T[]): T[] {
  const merged: T[] = [];
  let lastKey = "";
  for (const run of runs) {
    const key = JSON.stringify({ ...run, text: "" });
    const last = merged[merged.length - 1];
    if (last && key === lastKey) { merged[merged.length - 1] = { ...last, text: last.text + run.text }; continue; }
    merged.push(run); lastKey = key;
  }
  return merged;
}
function takeState(page:HTMLElement,saved?:Range|null):EditorState{const selection=getSelection();const caret=saved&&page.contains(saved.startContainer)?nodePath(page,saved.startContainer,saved.startOffset):selection?.rangeCount&&page.contains(selection.anchorNode)?nodePath(page,selection.anchorNode,selection.anchorOffset):null;const clone=page.cloneNode(true)as HTMLElement;clearPageSplits(clone);for(const block of clone.querySelectorAll<HTMLElement>("[data-page-push]")){block.removeAttribute("data-page-push");block.style.removeProperty("--page-push-mt");if(!block.getAttribute("style"))block.removeAttribute("style")}clone.style.removeProperty("min-height");return{html:clone.innerHTML,attrs:JSON.stringify(PAGE_ATTRS.map(name=>clone.getAttribute(name))),caret}}
function restoreState(page:HTMLElement,state:EditorState,caret:number[]|null){const zoom=page.style.zoom;page.innerHTML=state.html;const attrs=JSON.parse(state.attrs)as(string|null)[];PAGE_ATTRS.forEach((name,index)=>{const value=attrs[index];if(value===null)page.removeAttribute(name);else page.setAttribute(name,value)});page.style.zoom=zoom;
 let node:Node=page;const firstBody=[...page.children].find(child=>child.tagName!=="HEADER"&&child.tagName!=="FOOTER");const path=caret??(firstBody?[[...page.childNodes].indexOf(firstBody),0]:[0]);for(const index of path.slice(0,-1)){const next=node.childNodes[index];if(!next)break;node=next}const offset=Math.min(path.at(-1)??0,node.nodeType===3?(node.textContent??"").length:node.childNodes.length);try{page.focus();getSelection()?.collapse(node,offset)}catch{}}
// Splits an underline span so that only the part inside `range` stays in it; the parts before
// and after become sibling copies of the span (same underline), and the middle one is returned.
function isolateUnderline(item:HTMLElement,range:Range):HTMLElement{
 const piece=(start:[Node,number],end:[Node,number])=>{const part=document.createRange();part.setStart(...start);part.setEnd(...end);if(part.collapsed)return null;const fragment=part.extractContents();if(!(fragment.textContent??"").length&&!fragment.querySelector?.("img"))return null;const copy=item.cloneNode(false)as HTMLElement;copy.append(fragment);return copy};
 if(item.contains(range.startContainer)&&item!==range.startContainer||item===range.startContainer&&range.startOffset>0){const before=piece([item,0],[range.startContainer,range.startOffset]);if(before)item.before(before)}
 if(item.contains(range.endContainer)&&item!==range.endContainer||item===range.endContainer&&range.endOffset<item.childNodes.length){const after=piece([range.endContainer,range.endOffset],[item,item.childNodes.length]);if(after)item.after(after)}
 return item}
// ---- Pages, as Word shows them ----
// Separate sheets (the paper's height, from Page Setup) with a grey gap between them, each painted in
// the Page Color. The header sits 0.5" from the top of every sheet and the footer 0.5" from the bottom
// (Word's Header/Footer from Top/Bottom); the real, editable ones are on the first sheet and every other
// sheet shows a copy (drawHeaderFooterCopies). The body text runs from the top margin to the bottom margin
// of each sheet, or below a header / above a footer that is taller than its margin, as in Word.
// A paragraph or list item that does not fit at the bottom of a sheet is split between its lines, as Word
// does (Widow/Orphan control: at least two lines on each sheet, else the whole paragraph moves); a table
// is split between its rows. Display only: a whole-block move is a CSS margin from --page-push-mt and a
// split is a non-editable spacer (data-page-split) between two lines, never the paragraph's own (saved,
// graded) spacing or text; the page count goes in data-page-count for the status bar.
const PAGE_GAP_PX = 22;
const HEADER_FOOTER_DISTANCE_PX = 48;
// Removes the spacers that split paragraphs between sheets, and joins the text they had cut in two.
function clearPageSplits(root: ParentNode) {
  for (const spacer of root.querySelectorAll<HTMLElement>("[data-page-split]")) { const parent = spacer.parentNode; spacer.remove(); parent?.normalize(); }
}
// Bullets or numbering on a selection that reaches a table: the browser's list command wraps the whole table in a
// bullet item (<li><table>) or puts lists inside its cells, and the table was then saved as one list paragraph --
// every table question scored 0 (Test 2, 3 Nov). The table goes back out between the list items before and after it,
// and lists the command just made inside cells are undone (the ones there before are kept).
function keepTablesOutOfLists(root: HTMLElement, cellListsBefore: Set<HTMLElement>) {
  for (const cellList of root.querySelectorAll<HTMLElement>("td ul,td ol,th ul,th ol")) {
    if (cellListsBefore.has(cellList)) continue;
    [...cellList.children].forEach((item, index) => { if (index > 0) cellList.before(document.createElement("br")); while (item.firstChild) cellList.before(item.firstChild); });
    cellList.remove();
  }
  // The browser may nest the new list in the paragraph before (<p><ul><li>…</li><li><table>…</ul></p>), so a table in
  // a list at any depth goes back to the top level, after the block that holds the list.
  for (const table of root.querySelectorAll<HTMLElement>("ul table, ol table")) {
    if (table.parentElement?.closest("td,th")) continue;
    const item = table.closest("li"), list = item?.parentElement;
    if (!item || !list) continue;
    let top: HTMLElement = list;
    while (top.parentElement && top.parentElement !== root) top = top.parentElement;
    const later = [...list.children].slice([...list.children].indexOf(item) + 1);
    top.after(table);
    if (later.length) { const rest = list.cloneNode(false) as HTMLElement; rest.removeAttribute("id"); for (const next of later) rest.appendChild(next); table.after(rest); }
    if (!(item.textContent ?? "").trim()) item.remove();
    if (!list.children.length) list.remove();
    if (top !== list && top.isConnected && !(top.textContent ?? "").trim() && !top.querySelector("img,table")) top.remove();
  }
}
// A triple-click selects the whole paragraph in Word, even when the paragraph is split between two pages. The
// browser takes the non-editable page-split spacer for the end of a paragraph, so it selected only the half above
// or below the page break, and an effect applied to "paragraph 3" reached only that half (wrong marks).
function selectWholeSplitParagraph() {
  const selection = getSelection();
  if (!selection?.rangeCount) return;
  // The start of the selection: a triple-click often ends it at the start of the next paragraph.
  const node = selection.getRangeAt(0).startContainer;
  const block = (node instanceof Element ? node : node.parentElement)?.closest("p,li");
  // Every triple-click, not only a split paragraph's: the browser often ended it at the start of the next paragraph
  // (or, beside highlighted words in a bullet, short of the end), so the paragraph was not cleanly selected
  // (owner, 13 Dec 2026, Live Exam 28).
  if (!block || !block.closest('[contenteditable="true"]') || block.closest("header,footer")) return;
  const range = document.createRange();
  range.selectNodeContents(block);
  selection.removeAllRanges(); selection.addRange(range);
}
// Backspace (Delete) right after (before) a page split: the browser would delete the non-editable spacer
// (which the next layout puts back, so the key seemed to do nothing) or, at the end of the line before it,
// the hidden space and the letter before it. Deletes exactly the one character on the other side, as Word.
function deleteBesidePageSplit(forward: boolean) {
  const selection = getSelection();
  if (!selection?.rangeCount || !selection.isCollapsed) return false;
  const { startContainer: node, startOffset: offset } = selection.getRangeAt(0);
  const neighbour = node.nodeType === Node.TEXT_NODE ? (!forward && offset === 0 ? node.previousSibling : forward && offset === (node as Text).length ? node.nextSibling : null) : (forward ? node.childNodes[offset] : node.childNodes[offset - 1]) ?? null;
  if (!(neighbour instanceof HTMLElement) || !neighbour.dataset.pageSplit) return false;
  const block = neighbour.parentElement?.closest("p,li");
  if (!block) return false;
  const texts: Text[] = [];
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  for (let text = walker.nextNode() as Text | null; text; text = walker.nextNode() as Text | null) if (text.data) texts.push(text);
  const position = (text: Text) => neighbour.compareDocumentPosition(text);
  const target = forward ? texts.find(text => position(text) & Node.DOCUMENT_POSITION_FOLLOWING) : texts.filter(text => position(text) & Node.DOCUMENT_POSITION_PRECEDING).at(-1);
  if (!target) return false;
  const characters = [...target.data];
  const removed = forward ? characters.shift() : characters.pop();
  if (removed === undefined) return false;
  target.data = characters.join("");
  const caret = document.createRange();
  caret.setStart(target, forward ? 0 : target.data.length); caret.collapse(true);
  selection.removeAllRanges(); selection.addRange(caret);
  return true;
}
function paginatePages(page: HTMLElement, sheetHeight: number, zoom: number) {
  const style = getComputedStyle(page), num = (value: string) => Number.parseFloat(value) || 0;
  const padTop = num(style.paddingTop), padBottom = num(style.paddingBottom), step = sheetHeight + PAGE_GAP_PX;
  for (const pushed of page.querySelectorAll<HTMLElement>("[data-page-push]")) { delete pushed.dataset.pagePush; for (const name of ["--page-push-mt", "--page-push-white", "--page-push-gap", "--page-push-pad", "--page-push-border"]) pushed.style.removeProperty(name); }
  clearPageSplits(page);
  page.style.setProperty("--word-page-color", page.style.backgroundColor || "#fff");
  page.style.setProperty("--word-margin-left", style.paddingLeft);
  page.style.setProperty("--word-margin-right", style.paddingRight);
  const top = () => page.getBoundingClientRect().top;
  const header = page.querySelector<HTMLElement>(":scope > header"), footer = page.querySelector<HTMLElement>(":scope > footer");
  const height = (element: HTMLElement | null) => element ? element.getBoundingClientRect().height / zoom : 0;
  const footerTop = sheetHeight - HEADER_FOOTER_DISTANCE_PX - height(footer);
  page.style.setProperty("--word-header-top", `${HEADER_FOOTER_DISTANCE_PX}px`);
  page.style.setProperty("--word-footer-top", `${footerTop}px`);
  // Where the body text starts and ends on each sheet.
  const bodyTop = Math.max(padTop, header ? HEADER_FOOTER_DISTANCE_PX + height(header) + 6 : 0);
  const bodyBottom = Math.max(bodyTop + 24, Math.min(sheetHeight - padBottom, footer ? footerTop - 6 : sheetHeight));
  page.style.setProperty("--word-body-top", `${bodyTop}px`);
  page.style.setProperty("--word-body-bottom", `${bodyBottom}px`);
  const blocks = [...page.children].flatMap(child => (child.tagName === "UL" || child.tagName === "OL" ? [...child.children] : [child])).filter(child => child.tagName !== "FOOTER" && child.tagName !== "HEADER") as HTMLElement[];
  const usable = bodyBottom - bodyTop;
  const sheetOf = (y: number) => Math.max(0, Math.floor(y / step));
  const moveTo = (block: HTMLElement, blockTop: number, target: number) => {
    let margin = num(getComputedStyle(block).marginTop) + (target - blockTop);
    for (let attempt = 0; attempt < 3; attempt++) {
      block.dataset.pagePush = "true"; block.style.setProperty("--page-push-mt", `${margin}px`);
      const now = (block.getBoundingClientRect().top - top()) / zoom;
      if (Math.abs(now - target) < 0.5) break;
      margin += target - now;
    }
  };
  // A Page Break (or a Next Page section break) ends its sheet, as in Word: what follows starts at the top of the
  // next sheet, even when it would fit (Hindi Word Test 5 Q13: the table stayed under the break line, 22 Nov 2026).
  let breakSheet: number | null = null;
  for (const block of blocks) {
    const breakKind = block.dataset.blockType;
    if (block.tagName === "HR" && (breakKind === "page-break" || breakKind === "section-break")) {
      breakSheet = sheetOf((block.getBoundingClientRect().top - top()) / zoom);
      continue;
    }
    if (breakSheet !== null) {
      const startTop = (block.getBoundingClientRect().top - top()) / zoom, nextSheetTop = (breakSheet + 1) * step + bodyTop;
      if (startTop < nextSheetTop - 0.5) moveTo(block, startTop, nextSheetTop);
      breakSheet = null;
    }
    if (block.tagName === "TABLE") {
      // A table that starts so low on a sheet that its first row does not fit there starts the next sheet instead.
      // Without this a table taller than a page (which the rows below are split for) was left where it was and its
      // rows ran down over the bottom margin, the grey gap and the next sheet's top margin.
      const firstRow = (block as HTMLTableElement).rows[0], tableRect = block.getBoundingClientRect();
      if (firstRow) {
        const rowRect = firstRow.getBoundingClientRect(), rowTop = (rowRect.top - top()) / zoom, rowBottom = (rowRect.bottom - top()) / zoom, sheet = sheetOf(rowTop);
        if (rowBottom > sheet * step + bodyBottom + 0.5 && rowBottom - rowTop <= usable) moveTo(block, (tableRect.top - top()) / zoom, (sheet + 1) * step + bodyTop);
      }
      if (paginateTableRows(block as HTMLTableElement, { top, zoom, step, sheetHeight, padTop: bodyTop, padBottom: sheetHeight - bodyBottom, usable })) continue;
    }
    const rect = block.getBoundingClientRect(), blockTop = (rect.top - top()) / zoom, blockBottom = (rect.bottom - top()) / zoom;
    const sheet = sheetOf(blockTop), sheetTextTop = sheet * step + bodyTop, sheetTextBottom = sheet * step + bodyBottom;
    // Starts above the body (a tall header): down to where the body starts.
    if (blockTop < sheetTextTop - 0.5 && blockTop >= sheet * step - 0.5) { moveTo(block, blockTop, sheetTextTop); continue; }
    if (blockBottom <= sheetTextBottom + 0.5) continue;
    const splittable = block.tagName === "P" || block.tagName === "LI";
    if (splittable && splitBetweenSheets(block, { top, zoom, step, bodyTop, bodyBottom })) continue;
    if (blockBottom - blockTop > usable) {
      // Taller than a whole sheet, so it cannot move down in one piece, and it could not be split here because fewer
      // than two of its lines fit on this sheet (Widow/Orphan control). It starts the next sheet instead and is split
      // from there; left where it was, it ran down over the bottom margin, the grey gap and the sheets below.
      if (splittable && blockTop > sheetTextTop + 0.5) { moveTo(block, blockTop, (sheet + 1) * step + bodyTop); splitBetweenSheets(block, { top, zoom, step, bodyTop, bodyBottom }); }
      continue;
    }
    if (blockTop <= sheetTextTop + 0.5 && blockTop >= sheet * step) continue;
    moveTo(block, blockTop, (sheet + 1) * step + bodyTop);
  }
  const last = blocks.at(-1);
  const end = (last ? (last.getBoundingClientRect().bottom - top()) / zoom : 0) + (sheetHeight - bodyBottom);
  const sheets = Math.max(1, Math.ceil((end - 1) / step));
  page.dataset.pageCount = String(sheets);
  page.style.setProperty("--word-page-height", `${sheetHeight}px`);
  page.style.setProperty("--word-page-step", `${step}px`);
  const minHeight = `${Math.round(sheets * step - PAGE_GAP_PX)}px`;
  if (page.style.minHeight !== minHeight) page.style.minHeight = minHeight;
  drawSheetBorders(page, sheets, sheetHeight, step, zoom);
  drawHeaderFooterCopies(page, sheets, step, zoom);
}

// The lines of a paragraph as laid out: each line's top and bottom (page coordinates, unzoomed) and the
// text position where it starts. The drop cap's letters and nested lists are not lines of this paragraph.
function paragraphLines(block: HTMLElement, sheet: { top: () => number; zoom: number }) {
  const lines: { top: number; bottom: number; node: Text; offset: number }[] = [];
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  const range = document.createRange(), origin = sheet.top();
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const parent = node.parentElement;
    if (!parent || parent.closest("[data-drop-cap]") || parent.closest("li,p,header,footer,td,th") !== block) continue;
    const text = node.data;
    for (let index = 0; index < text.length; index++) {
      if (/\s/.test(text[index])) continue;
      range.setStart(node, index); range.setEnd(node, index + 1);
      const rect = range.getClientRects()[0];
      if (!rect || rect.height === 0) continue;
      const charTop = (rect.top - origin) / sheet.zoom, charBottom = (rect.bottom - origin) / sheet.zoom, line = lines.at(-1);
      // A new line starts below the middle of the last one (a font box is often taller than the line spacing).
      if (!line || charTop >= (line.top + line.bottom) / 2) lines.push({ top: charTop, bottom: charBottom, node, offset: index });
      else { line.top = Math.min(line.top, charTop); line.bottom = Math.max(line.bottom, charBottom); }
    }
  }
  return lines;
}
// Splits a paragraph that runs past the bottom of a sheet between two of its lines, as Word does: the
// lines that fit stay, the rest start the next sheet at its top margin. Widow/Orphan control: a sheet
// never keeps a paragraph's single first line or gets its single last line. Returns false when the
// paragraph should move to the next sheet whole instead.
function splitBetweenSheets(block: HTMLElement, sheet: { top: () => number; zoom: number; step: number; bodyTop: number; bodyBottom: number }) {
  const capLines = block.querySelector("[data-drop-cap]") ? Number(block.dataset.dropCapLines) || 3 : 0;
  let split = false;
  for (let guard = 0; guard < 40; guard++) {
    const lines = paragraphLines(block, sheet);
    const index = lines.findIndex(line => line.bottom > Math.floor(line.top / sheet.step) * sheet.step + sheet.bodyBottom + 0.5);
    if (index < 0) return split;
    const number = Math.floor(lines[index].top / sheet.step), firstOnSheet = lines.findIndex(line => line.top >= number * sheet.step);
    let at = index;
    if (lines.length - at < 2) at = lines.length - 2;
    if (at - firstOnSheet < 2 || at < capLines) { if (!split && firstOnSheet === 0) return false; if (at - firstOnSheet < 1) return split; }
    const line = lines[at];
    const lineHeight = Number.parseFloat(getComputedStyle(block).lineHeight) || (line.bottom - line.top) * 1.15;
    const leading = Math.max(0, (lineHeight - (line.bottom - line.top)) / 2);
    const target = (number + 1) * sheet.step + sheet.bodyTop + leading;
    const spacer = document.createElement("span");
    spacer.dataset.pageSplit = "true"; spacer.contentEditable = "false"; spacer.setAttribute("aria-hidden", "true");
    spacer.style.display = "block"; spacer.style.height = `${Math.max(0, target - line.top)}px`;
    const after = line.offset > 0 ? line.node.splitText(line.offset) : line.node;
    after.parentNode?.insertBefore(spacer, after);
    // The spacer's height is in the paragraph's own (zoomed) pixels; correct it so the line lands exactly.
    for (let attempt = 0; attempt < 2; attempt++) {
      const probe = document.createRange(); probe.setStart(after, 0); probe.setEnd(after, Math.min(1, after.data.length));
      const rect = probe.getClientRects()[0]; if (!rect) break;
      const now = (rect.top - sheet.top()) / sheet.zoom; if (Math.abs(now - target) < 0.5) break;
      spacer.style.height = `${Math.max(0, Number.parseFloat(spacer.style.height) + target - now)}px`;
    }
    paintSplitSpacer(block, spacer, sheet, number);
    split = true;
  }
  return split;
}

// A bordered or shaded paragraph split between sheets: as in Word, its border closes below the last line on
// the first sheet and opens again above the first line on the next, and nothing of it crosses the bottom
// margin, the grey gap, the next sheet's top margin or its header. The spacer reaches over the paragraph's
// padding and side borders and paints the paper (Page Color), the gap and the two closing lines itself.
function paintSplitSpacer(block: HTMLElement, spacer: HTMLElement, sheet: { top: () => number; zoom: number; step: number }, number: number) {
  const style = getComputedStyle(block), px = (value: string) => Number.parseFloat(value) || 0;
  const side = (name: "Top" | "Right" | "Bottom" | "Left") => style[`border${name}Style`] !== "none" && px(style[`border${name}Width`]) > 0 ? { width: px(style[`border${name}Width`]), color: style[`border${name}Color`] } : null;
  const top = side("Top"), bottom = side("Bottom"), left = side("Left"), right = side("Right");
  const shaded = Boolean(style.backgroundColor) && !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(style.backgroundColor);
  if (!top && !bottom && !left && !right && !shaded) return;
  spacer.style.position = "relative";
  // One pixel past the side borders as well: at a fractional position exactly the border width left a faint sliver
  // of the left/right border running down through the page gap and the next page's header.
  spacer.style.marginLeft = `-${px(style.paddingLeft) + (left?.width ?? 0) + (left ? 1 : 0)}px`;
  spacer.style.marginRight = `-${px(style.paddingRight) + (right?.width ?? 0) + (right ? 1 : 0)}px`;
  const y = (spacer.getBoundingClientRect().top - sheet.top()) / sheet.zoom;
  const paperEnd = Math.max(0, (number + 1) * sheet.step - PAGE_GAP_PX - y), gapEnd = Math.max(paperEnd, (number + 1) * sheet.step - y);
  const paper = "var(--word-page-color, #fff)", layers: string[] = [], sizes: string[] = [], positions: string[] = [];
  // The closing and reopening lines span the box only, not the extra pixel each side.
  const inL = left ? 1 : 0, inR = right ? 1 : 0, span = `calc(100% - ${inL + inR}px)`;
  if (bottom) { layers.push(`linear-gradient(${bottom.color}, ${bottom.color})`); sizes.push(`${span} ${bottom.width}px`); positions.push(`${inL}px 0`); }
  if (top) { layers.push(`linear-gradient(${top.color}, ${top.color})`); sizes.push(`${span} ${top.width}px`); positions.push(`${inL}px 100%`); }
  layers.push(`linear-gradient(to bottom, ${paper} 0 ${paperEnd}px, #d4d4d4 ${paperEnd}px ${gapEnd}px, ${paper} ${gapEnd}px 100%)`); sizes.push("100% 100%"); positions.push("0 0");
  spacer.style.backgroundImage = layers.join(", "); spacer.style.backgroundSize = sizes.join(", "); spacer.style.backgroundPosition = positions.join(", "); spacer.style.backgroundRepeat = "no-repeat";
}

// The header and the footer on every sheet after the first: copies of the real ones (which are on the
// first sheet), in a layer beside the page, with each page number field counting on from the first.
function drawHeaderFooterCopies(page: HTMLElement, sheets: number, step: number, zoom: number) {
  const frame = page.parentElement;
  if (!frame) return;
  let layer = frame.querySelector<HTMLDivElement>(":scope > .word-hf-layer");
  const parts = [page.querySelector<HTMLElement>(":scope > header"), page.querySelector<HTMLElement>(":scope > footer")].filter((part): part is HTMLElement => Boolean(part));
  if (sheets < 2 || !parts.length) { layer?.replaceChildren(); return; }
  if (!layer) { layer = document.createElement("div"); layer.className = "word-hf-layer"; layer.setAttribute("aria-hidden", "true"); frame.appendChild(layer); }
  const origin = frame.getBoundingClientRect(), box = page.getBoundingClientRect(), computed = getComputedStyle(page), copies: HTMLElement[] = [];
  for (let sheet = 1; sheet < sheets; sheet++) for (const part of parts) {
    const rect = part.getBoundingClientRect(), partStyle = getComputedStyle(part);
    const copy = part.cloneNode(true) as HTMLElement;
    copy.removeAttribute("id");
    for (const element of copy.querySelectorAll("[id]")) element.removeAttribute("id");
    for (const field of copy.querySelectorAll<HTMLElement>('[data-field^="page-number"]')) field.textContent = (field.textContent ?? "").replace(/\d+/, value => String(Number(value) + sheet));
    const holder = document.createElement("div");
    holder.className = "word-hf-copy";
    holder.style.cssText = `zoom:${zoom};left:${(rect.left - origin.left) / zoom}px;top:${(rect.top - origin.top) / zoom + sheet * step}px;width:${rect.width / zoom}px;font-family:${computed.fontFamily};font-size:${computed.fontSize};line-height:${computed.lineHeight};color:${computed.color};padding:${partStyle.padding};text-align:${partStyle.textAlign}`;
    copy.style.position = "static"; copy.style.margin = "0"; copy.style.padding = "0"; copy.style.border = "0";
    // The real header/footer's editing classes (a dashed cyan line) are hidden by the page's CSS; a copy is outside it.
    copy.removeAttribute("class");
    holder.append(copy); copies.push(holder);
  }
  layer.replaceChildren(...copies);
}

// A table that does not fit at the bottom of a sheet is split between rows, as Word does: the rows
// that fit stay, and the first row that does not starts the next sheet below its top margin. The
// row's cells get that much extra top padding, drawn as the paper (white, the grey gap, white) with
// the row's top and side borders moved down to the new sheet (CSS: tr[data-page-push]). Display only,
// like the paragraph moves. Returns false when the first row itself does not fit (the whole table
// then moves, as a paragraph does).
function paginateTableRows(table: HTMLTableElement, sheet: { top: () => number; zoom: number; step: number; sheetHeight: number; padTop: number; padBottom: number; usable: number }) {
  const rows = [...table.rows].filter(row => row.closest("table") === table);
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index], rect = row.getBoundingClientRect(), rowTop = (rect.top - sheet.top()) / sheet.zoom, rowBottom = (rect.bottom - sheet.top()) / sheet.zoom;
    const number = Math.floor(rowTop / sheet.step), textBottom = number * sheet.step + sheet.sheetHeight - sheet.padBottom;
    if (rowBottom <= textBottom + 0.5 || rowBottom - rowTop > sheet.usable) continue;
    if (index === 0) return false;
    // Read before the row is marked: getComputedStyle is live, and the marking changes both.
    const cellStyle = row.cells[0] ? getComputedStyle(row.cells[0]) : null, pad = cellStyle?.paddingTop || "0px", border = cellStyle && cellStyle.borderLeftStyle !== "none" && Number.parseFloat(cellStyle.borderLeftWidth) > 0 ? cellStyle.borderLeftColor : "transparent";
    const target = (number + 1) * sheet.step + sheet.padTop, push = target - rowTop;
    row.dataset.pagePush = "true";
    row.style.setProperty("--page-push-mt", `${push}px`);
    row.style.setProperty("--page-push-white", `${number * sheet.step + sheet.sheetHeight - rowTop}px`);
    row.style.setProperty("--page-push-gap", `${(number + 1) * sheet.step - rowTop}px`);
    row.style.setProperty("--page-push-pad", pad);
    row.style.setProperty("--page-push-border", border);
  }
  return true;
}

// The page border on every sheet, placed by Word's Page Border > Options (lib/word-page-border.ts): Measure from
// "Edge of page" (the default: each distance from the paper's edge, whatever the margins) or "Text" (each distance
// outward from the margins, so a margin change moves the border), only on the sides that have one. The geometry is
// worked out from the page's padding (its margins) every time the pages are laid out. The page element's own CSS
// border (what is saved) is hidden while sheets are drawn.
function drawSheetBorders(page: HTMLElement, sheets: number, sheetHeight: number, step: number, zoom: number) {
  const frame = page.parentElement;
  if (!frame) return;
  let layer = frame.querySelector<HTMLDivElement>(":scope > .word-pageborder-layer");
  const style = page.style, sides = (["top", "right", "bottom", "left"] as const).map(side => [side, style.getPropertyValue(`border-${side}`)] as const).filter(([, value]) => value && !value.startsWith("0px") && !value.includes("none"));
  if (!sides.length) { layer?.replaceChildren(); delete page.dataset.sheetBorders; return; }
  if (!layer) { layer = document.createElement("div"); layer.className = "word-pageborder-layer"; layer.setAttribute("aria-hidden", "true"); frame.appendChild(layer); }
  page.dataset.sheetBorders = "true";
  const parsedBorder = parsePageBorder(pageBorderText(page));
  const options = parsedBorder?.options ?? defaultBorderOptions("page"), apply = parsedBorder?.apply ?? WHOLE_DOCUMENT;
  const origin = frame.getBoundingClientRect(), box = page.getBoundingClientRect(), boxes: HTMLDivElement[] = [];
  const computed = getComputedStyle(page), px = (value: string) => Number.parseFloat(value) || 0;
  const marginTop = px(computed.paddingTop), marginBottom = px(computed.paddingBottom), marginLeft = px(computed.paddingLeft), marginRight = px(computed.paddingRight);
  const pageWidth = box.width / zoom;
  // The header is on the first sheet and the footer on the last one (they are blocks of the document, not repeated).
  const header = page.querySelector<HTMLElement>(":scope > header"), footer = page.querySelector<HTMLElement>(":scope > footer");
  const headerBottom = header ? (header.getBoundingClientRect().bottom - box.top) / zoom : null, footerTop = footer ? (footer.getBoundingClientRect().top - box.top) / zoom : null;
  // Apply to "This section...": each Next Page section break starts a section on the sheet after it (pagination puts
  // what follows the break at the top of the next sheet), so a sheet's section is how many sections started by then.
  const sectionStarts = [0];
  if (apply.section !== null) for (const hr of page.querySelectorAll<HTMLElement>(":scope > hr[data-block-type=\"section-break\"]")) {
    const next = hr.nextElementSibling as HTMLElement | null;
    const at = next ? Math.floor(((next.getBoundingClientRect().top - box.top) / zoom + 1) / step) : Math.floor(((hr.getBoundingClientRect().top - box.top) / zoom) / step) + 1;
    sectionStarts.push(Math.max(at, sectionStarts[sectionStarts.length - 1] + 1));
  }
  for (let sheet = 0; sheet < sheets; sheet++) {
    const section = sectionStarts.filter(start => start <= sheet).length;
    if (!borderOnSheet(apply, section, sectionStarts.includes(sheet))) continue;
    const sheetBox = document.createElement("div");
    const rect = pageBorderRect(options, { pageWidth, sheetHeight, marginTop, marginRight, marginBottom, marginLeft, headerBottom: sheet === 0 ? headerBottom : null, footerTop: sheet === sheets - 1 && footerTop !== null ? footerTop - sheet * step : null });
    sheetBox.style.cssText = `left:${box.left - origin.left + rect.left * zoom}px;top:${box.top - origin.top + (sheet * step + rect.top) * zoom}px;width:${rect.width * zoom}px;height:${rect.height * zoom}px`;
    for (const [side, value] of sides) sheetBox.style.setProperty(`border-${side}`, value);
    // A Wave / Double wave border is a transparent border painted with a wave picture (setPageBorder): the picture
    // has to come along too, or the sheet's border is there but invisible.
    if (style.borderImage) sheetBox.style.borderImage = style.borderImage;
    // Setting: Shadow (a dark band right and below) or 3-D (a light band left and above), as Word draws them.
    if (parsedBorder?.effect === "shadow") sheetBox.style.boxShadow = `${4 * zoom}px ${4 * zoom}px 0 #000`;
    else if (parsedBorder?.effect === "3d") sheetBox.style.boxShadow = `${-2 * zoom}px ${-2 * zoom}px 0 #999`;
    boxes.push(sheetBox);
  }
  layer.replaceChildren(...boxes);
}

// Words only underline, as in Word: each word underlined, the spaces between them not. CSS can
// only underline a whole span (spaces included), so the span's own line is hidden and a line
// is drawn under every word in a layer beside the page. Display only: the saved run is
// unchanged (underline, words-only).
function drawWordsOnlyUnderlines(page: HTMLElement) {
  const frame = page.parentElement;
  if (!frame) return;
  let layer = frame.querySelector<HTMLDivElement>(":scope > .word-wordsonly-layer");
  const spans = [...page.querySelectorAll<HTMLElement>('[data-underline-style="words-only"], [data-underline-words-only="true"]')];
  if (!spans.length) { layer?.replaceChildren(); return; }
  if (!layer) { layer = document.createElement("div"); layer.className = "word-wordsonly-layer"; layer.setAttribute("aria-hidden", "true"); frame.appendChild(layer); }
  const origin = frame.getBoundingClientRect(), lines: HTMLDivElement[] = [];
  for (const span of spans) {
    const color = span.dataset.underlineColor ? (span.dataset.underlineColor.startsWith("#") ? span.dataset.underlineColor : `#${span.dataset.underlineColor}`) : "";
    const thickness = Math.max(1, Number(span.dataset.underlineThickness) || 1);
    const walker = document.createTreeWalker(span, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
      if (node.parentElement?.closest("[data-underline-style]") !== span) continue;
      const lineColor = color || getComputedStyle(node.parentElement as Element).color;
      for (const word of node.data.matchAll(/\S+/g)) {
        const range = document.createRange(); range.setStart(node, word.index ?? 0); range.setEnd(node, (word.index ?? 0) + word[0].length);
        for (const box of range.getClientRects()) {
          if (!box.width) continue;
          const line = document.createElement("div");
          line.style.cssText = `left:${box.left - origin.left}px;top:${box.bottom - origin.top - Math.max(2, box.height * 0.1)}px;width:${box.width}px;height:${thickness}px;background:${lineColor}`;
          lines.push(line);
        }
      }
    }
  }
  layer.replaceChildren(...lines);
}

// The page border as saved in pageLayout.border: a CSS border, plus " sides:bottom,right" when it
// is only on some sides (Word's Page Border tab lets any side be switched off).
// Word's Wave / Double wave page borders: CSS has no wavy border, so the chosen sides get a border
// drawn from a small wave picture (border-image). The saved text stays e.g. "2px wave #00B050 sides:top,bottom".
function waveBorderImage(color: string, double: boolean) {
  const line = (y: number) => `M0 ${y} q2.5 -3 5 0 t5 0 t5 0 t5 0 t5 0 t5 0 t5 0`;
  const horizontal = double ? `${line(3)} M0 0 ${line(7)}` : line(4);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'><g fill='none' stroke='${color}' stroke-width='1.2'><path d='${horizontal}'/><path d='${horizontal}' transform='translate(0 24)'/><path d='${horizontal}' transform='rotate(90 16 16) translate(0 0)'/><path d='${horizontal}' transform='rotate(90 16 16) translate(0 24)'/></g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 8 round`;
}
function setPageBorder(page: HTMLElement, text: string) {
  page.style.border = page.style.borderTop = page.style.borderRight = page.style.borderBottom = page.style.borderLeft = "";
  page.style.borderImage = "";
  delete page.dataset.pageBorder;
  if (!text) return;
  // The options (Measure from, distances...) are part of the saved text but not of the CSS line: drawSheetBorders reads them.
  const parsed = parsePageBorder(text), line = parsed?.css ?? "", chosenSides = parsed?.sides ?? null;
  const wave = /^(\d+(?:\.\d+)?)px (wave|doubleWave) #?([0-9a-f]{6})$/i.exec(line);
  if (wave) {
    page.dataset.pageBorder = text;
    const sides = (chosenSides ?? ["top", "right", "bottom", "left"]).filter(side => ["top", "right", "bottom", "left"].includes(side));
    for (const side of sides) page.style.setProperty(`border-${side}`, "8px solid transparent");
    page.style.borderImage = waveBorderImage(`#${wave[3]}`, wave[2] === "doubleWave");
    return;
  }
  if (!chosenSides) { page.style.border = line; if (text !== line) page.dataset.pageBorder = text; return; }
  const sides = chosenSides.filter(side => ["top", "right", "bottom", "left"].includes(side));
  page.dataset.pageBorder = text;
  for (const side of sides) page.style.setProperty(`border-${side}`, line);
}
function pageBorderText(page: HTMLElement): string | null {
  return page.dataset.pageBorder || page.style.border || null;
}

// As in Word, a document never ends with a table (or a page break, picture...): there is always an empty paragraph after it,
// so a student can click below a table to type or insert there (Insert > Table "at the end" put the new table before it).
// Empty paragraphs are not counted by marking, so this moves no question's paragraph.
function ensureTrailingParagraph(page:HTMLElement){const body=[...page.children].filter(child=>!/^(HEADER|FOOTER)$/.test(child.tagName)&&!(child as HTMLElement).dataset.blockType?.match(/^(header|footer)$/));const last=body.at(-1);
  // An empty last paragraph without a line break has no height (an empty <span> only), so it could not be clicked.
  if(last?.tagName==="P"&&!(last.textContent??"").length&&!last.querySelector("br,img,table")){last.appendChild(document.createElement("br"));return}
  if(!last||/^(P|UL|OL)$/.test(last.tagName))return;const paragraph=document.createElement("p");paragraph.appendChild(document.createElement("br"));last.after(paragraph)}
function renderStructuredSnapshot(editor:HTMLDivElement|null,snapshot:ReturnType<typeof toSnapshot>){renderSnapshot(editor,snapshot);if(!editor)return;applySavedPageLayout(editor,snapshot.pageLayout);snapshot.blocks.forEach((block,index)=>{/* Tables keep the element renderSnapshot built with renderTableAttrs: createEditorBlock rebuilds only the cell text, which dropped every saved cell format (font size, double strikethrough, alignment, shading...) when an attempt reopened, and the next autosave then lost them. */if(!["paragraph","list-item","page-break","table"].includes(block.type)){const current=editor.children[index]as HTMLElement|undefined;if(current){const replacement=createEditorBlock(document,block);if(!["table","image","page-break","section-break"].includes(block.type))replacement.append(...current.childNodes);const measurements:Record<string,unknown>={};for(const key of["marginLeft","marginRight","lineHeight","marginTop","marginBottom"]as const)if(block.attrs[key]!=null)measurements[key]=block.attrs[key];replacement.dataset.originalMeasurements=JSON.stringify(measurements);current.replaceWith(replacement)}}const element=editor.children[index]as HTMLElement|undefined;if(!element||["table","image","page-break","section-break"].includes(block.type))return;const spans=[...element.querySelectorAll(":scope > span")];block.runs.forEach((run,runIndex)=>{const span=spans[runIndex]as HTMLElement|undefined;if(!span)return;if(run.bookmark)span.dataset.bookmark=run.bookmark;if(run.field)span.dataset.field=run.field;if(run.href){const link=document.createElement("a");link.href=run.href;span.replaceWith(link);link.append(span)}})});editor.replaceChildren(...regroupListElements([...editor.children]as HTMLElement[],snapshot.blocks,document));restoreHeaderFooterTabs(editor)}
function originalMeasurements(element:HTMLElement|null){if(!element?.dataset.originalMeasurements)return{}as Record<string,unknown>;try{const value=JSON.parse(element.dataset.originalMeasurements);return value&&typeof value==="object"?value as Record<string,unknown>:{}as Record<string,unknown>}catch{return{}as Record<string,unknown>}}
function measurementUnchanged(key:string,current:string,original:unknown){if(original===undefined)return false;const kind=key==="lineHeight"?"lineHeight":"length";return canonicalWordMeasurement(current,kind)===canonicalWordMeasurement(original,kind)}
// CSS has no dot-dash line style, so those two underlines are painted as a background pattern
// (globals.css) whose colour comes from this variable: the element's own underline colour.
// DESIGN > Watermark: Word draws the watermark behind the text on every page. It is painted on a layer
// over the page (multiply blend, so the text stays on top and readable), outside the editable document,
// so it is never typed into, found, counted or saved as text. The settings live on the page element
// (data-watermark-*) and are saved in pageLayout.
function WatermarkLayer({editor}:{editor:RefObject<HTMLDivElement|null>}){
 const[layer,setLayer]=useState<{text:string;font:string;size:string;color:string;semi:boolean;diagonal:boolean;left:number;top:number;width:number;pageHeight:number;pages:number;scale:number}|null>(null);
 useEffect(()=>{const page=editor.current;const frame=page?.parentElement;if(!page||!frame)return;
  const measure=()=>{const text=page.dataset.watermark;if(!text){setLayer(current=>current===null?current:null);return}
   const frameBox=frame.getBoundingClientRect(),box=page.getBoundingClientRect();const scale=page.offsetWidth?box.width/page.offsetWidth:1;
   const ratio=/^\s*([\d.]+)\s*\/\s*([\d.]+)\s*$/.exec(page.style.aspectRatio);const pageHeight=page.offsetWidth*(ratio?Number(ratio[2])/Number(ratio[1]):1.414);
   const next={text,font:page.dataset.watermarkFont||"Calibri",size:page.dataset.watermarkSize||"auto",color:page.dataset.watermarkColor||"C0C0C0",semi:page.dataset.watermarkSemitransparent!=="false",diagonal:page.dataset.watermarkLayout!=="horizontal",left:box.left-frameBox.left,top:box.top-frameBox.top,width:page.offsetWidth,pageHeight,pages:Math.max(1,Math.round(page.offsetHeight/pageHeight)),scale};
   setLayer(current=>current&&JSON.stringify(current)===JSON.stringify(next)?current:next)};
  measure();const resize=new ResizeObserver(measure);resize.observe(page);resize.observe(frame);const mutation=new MutationObserver(measure);mutation.observe(page,{attributes:true,attributeFilter:["data-watermark","data-watermark-font","data-watermark-size","data-watermark-color","data-watermark-semitransparent","data-watermark-layout","style"]});
  return()=>{resize.disconnect();mutation.disconnect()}},[editor]);
 if(!layer)return null;
 const width=layer.width,height=layer.pageHeight,span=layer.diagonal?Math.hypot(width,height)*0.8:width*0.8;
 // Size "Auto" fits the text across the page, as Word does.
 const fontPx=layer.size==="auto"?Math.min(200*4/3,span/Math.max(1,layer.text.length*0.6)):Number(layer.size)*4/3;
 return <div aria-hidden className="word-watermark-layer" style={{position:"absolute",left:layer.left,top:layer.top,width:width*layer.scale,height:height*layer.pages*layer.scale,pointerEvents:"none",overflow:"hidden",mixBlendMode:"multiply",zIndex:1}}>
  {Array.from({length:layer.pages},(_,index)=><div key={index} style={{position:"absolute",left:0,top:index*height*layer.scale,width:width*layer.scale,height:height*layer.scale,display:"flex",alignItems:"center",justifyContent:"center"}}><span style={{fontFamily:`"${layer.font}"`,fontSize:fontPx*layer.scale,color:`#${layer.color}`,opacity:layer.semi?0.5:1,transform:layer.diagonal?"rotate(-45deg)":undefined,whiteSpace:"nowrap",lineHeight:1,userSelect:"none"}}>{layer.text}</span></div>)}
 </div>}
// A font name as CSS: quoted, so names with digits or symbols work ("Kruti Dev 010" unquoted is not
// valid CSS -- the browser ignored it and Hindi showed as Segoe UI Kruti Dev keys: "ukyank gekjs").
function cssFontFamily(name:string){const trimmed=name.trim();return /^["']/.test(trimmed)||trimmed.includes(",")?trimmed:`"${trimmed.replace(/["\\]/g,"")}"`}
function syncPatternUnderlines(root:HTMLElement){for(const element of root.querySelectorAll<HTMLElement>('[data-underline-style="dot-dash"],[data-underline-style="dot-dot-dash"]')){const color=getComputedStyle(element).textDecorationColor;if(element.style.getPropertyValue("--word-underline-color")!==color)element.style.setProperty("--word-underline-color",color)}}
function underlineCssStyle(style:string):"solid"|"double"|"dotted"|"dashed"|"wavy"{return style==="double"?"double":style==="dotted"||style==="dot-dash"||style==="dot-dot-dash"?"dotted":style==="dashed"?"dashed":style==="wavy"?"wavy":"solid"}
// The text that becomes runs: everything except non-editable chrome, but a field (page number,
// date, symbol) IS content even though it is not editable -- page numbers used to be dropped on save,
// and enrichBlock read a different node list than makeBlock, which could shift run properties.
// A tab (span.word-tab, not editable so the caret stays outside it) is text: its "\t" is saved in the run.
function runTextNodes(element:Node){return textNodes(element).filter(node=>{const parent=node.parentElement;return Boolean(parent)&&(!parent!.closest('[contenteditable="false"]')||Boolean(parent!.closest("[data-field]"))||parent!.classList.contains("word-tab"))})}
// A drop cap "In margin", as in Word: the capital starts at the page's left edge (back by the page's left margin,
// --word-margin-left, so it follows Margins changes); a capital wider than the margin (a whole first word such as
// "Video") reaches into the text, and the paragraph's first lines wrap around it.
function placeCapInMargin(_block:HTMLElement,cap:HTMLElement,distanceInches:number){cap.style.float="left";cap.style.marginLeft="calc(-1 * var(--word-margin-left, 1in))";cap.style.marginRight=`${distanceInches}in`}
function textNodes(element:Node){const walker=document.createTreeWalker(element,NodeFilter.SHOW_TEXT);const nodes:Text[]=[];let node=walker.nextNode();while(node&&nodes.length<20000){nodes.push(node as Text);node=walker.nextNode()}return nodes}
function emptyBlock(){return{id:"block-empty",type:"paragraph",alignment:"left",runs:[emptyRun()],attrs:{} as Record<string,unknown>}}function emptyRun(){return{text:"",bold:false,italic:false,underline:false,underlineStyle:null,underlineColor:null,underlineThickness:null,underlineWordsOnly:false,strike:false,superscript:false,subscript:false,smallCaps:false,allCaps:false,hidden:false,outline:false,emboss:false,fontFamily:null,fontSize:null,color:null,highlight:null,charScale:null,charSpacing:null,charPosition:null,kerningEnabled:false,kerningMin:null}}
function approvedFont(value:string){const font=value.replace(/["']/g,"").split(",")[0].trim();return(APPROVED_WORD_FONTS as readonly string[]).includes(font)?font:null}
// getComputedStyle(...).fontSize is always reported in px (the DOM's
// unconditional unit for computed style), but every run's fontSize is
// stored and later re-rendered as `${run.fontSize}pt` (see renderSnapshot).
// This must convert px -> pt (the same *.75 factor already used correctly
// by fontDialog() and applyFontStep() elsewhere in this file) before
// storing it -- without it, a run declared at 14pt round-trips through
// toSnapshot() as literally "18.6667", then gets rendered back as
// "18.6667pt" the next time the document is loaded/restored (autosave
// restore, reopening a saved Model Answer, Compare Current) -- ~33%
// larger every round-trip, compounding on repeated saves. This was the
// real cause of a reported bug: paragraphs visibly growing/shrinking
// while working on the Model Answer page.
// Half points are kept (Word allows 18.5 pt); whole-number rounding saved 18.5 as 19.
function approvedSize(value:string){const size=Math.round(Number.parseFloat(value)*.75*2)/2;return Number.isFinite(size)&&size>=1&&size<=1638?size:null}
// getComputedStyle().backgroundColor for any element with no background set
// at all -- which is every run that was never highlighted -- resolves to
// "rgba(0, 0, 0, 0)" (fully transparent black) in every browser. The old
// rgba regex captured only the R/G/B groups and ignored the trailing alpha
// channel, so that transparent default was parsed as opaque black and
// silently written into every run's `highlight` field on every autosave --
// turning ordinary, never-highlighted text into a solid black bar the
// moment the document was saved and reloaded. Reading the alpha group (when
// present) and treating alpha<=0 as "no color at all" fixes it for both
// background and text color alike.
// Real reported bug (EFFICIENCY TEST 2): a bulleted paragraph carries no
// inline line spacing / spacing after of its own, so the Paragraph dialog
// opened with "1" and 0 pt and, on OK, silently changed the paragraph's line
// spacing even when only "Spacing after" was edited. Prefill from what is
// shown instead, as Word does.
function shownSpacing(block:HTMLElement){const style=getComputedStyle(block);const size=Number.parseFloat(style.fontSize)||16;const height=Number.parseFloat(style.lineHeight);const line=Number.isFinite(height)&&height>0?String(Math.round(height/size*100)/100):"1.15";const after=Math.round((Number.parseFloat(style.marginBottom)||0)*0.75*10)/10;return{line,after}}
function approvedColor(value:string){const hex=value.match(/^#([0-9a-f]{6})$/i)?.[1];if(hex)return hex.toUpperCase();const rgba=value.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/i);if(!rgba)return null;if(rgba[4]!==undefined&&Number(rgba[4])<=0)return null;return rgba.slice(1,4).map(part=>Number(part).toString(16).padStart(2,"0")).join("").toUpperCase()}function approvedCssColor(value:string){return approvedColor(value)}
function escapeHtml(value:string){return value.replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]!))}function safeId(value:string){return value.replace(/[^a-z0-9_-]/gi,"").slice(0,50)}function bounded(value:string,min:number,max:number){const number=Number(value);return Number.isFinite(number)?Math.max(min,Math.min(max,number)):min}function changeCase(value:string){if(!value)return value;if(value===value.toUpperCase())return value.toLowerCase();if(value===value.toLowerCase())return value.replace(/\b\p{L}/gu,char=>char.toUpperCase());return value.toUpperCase()}function safeImageSource(value:string){return /^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(value)&&value.length<750000}

// memo: the exam page around the editor redraws (clock, question bar) must not redraw the whole editor and ribbon.
export const RichDocumentEditor = memo(RichDocumentEditorImpl);
