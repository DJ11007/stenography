"use client";
import{useCallback,useEffect,useMemo,useRef,useState}from"react";
import{useRouter}from"next/navigation";
import{RichDocumentEditor}from"./rich-document-editor";
import{BackButton}from"@/app/_components/back-button";
import type{WorkingMatterSnapshot}from"@/lib/word-docx";
import{QuestionBar}from"@/components/efficiency/question-bar";
import{ConfirmDialog,ExamClock,FullscreenButton}from"@/components/efficiency/exam-chrome";
import{OtherAttemptWarning}from"@/components/efficiency/other-attempt-warning";

type Question={id:string;question_version_id:string;number:number;display_order:number;instruction:string|null;marks:number;section:string|null;is_visible:boolean};
type Snapshot={title:string;language:string;delivery_method:"onscreen"|"pdf";duration_seconds:number;question_count:number;maximum_marks:number;questions:Question[];pdf_path?:string;pdf_file_name?:string;pdf_size_bytes?:number;pdf_page_count?:number;pdf_uploaded_at?:string;working_matter:WorkingMatterSnapshot;editor_capabilities:Record<string,unknown>;show_questions?:boolean;question_toggle?:boolean};
// Accessible compact summary retained for assistive/test compatibility: Q{item.number} · {item.marks}

// A paper that starts already formatted (watermark, header, page colour ... to be removed -- migration
// 202611300070) carries its complete starting document; a new attempt (nothing autosaved yet) opens it.
function startDocumentOf(matter:WorkingMatterSnapshot|undefined){const start=(matter as {startDocument?:{schemaVersion?:string}}|undefined)?.startDocument;return start&&typeof start==="object"&&start.schemaVersion==="2"?start:undefined}

// liveExam: inside a Live Exam Center part — no Exit, and after submitting the exam page carries on (no result page).
export function WordWorkspace({attemptId,snapshot,status,durationSeconds,remainingSeconds,signedPdfUrl,initialDocument,liveExam}:{liveExam?:{onSubmitted:()=>void;deadlineAt?:number;serverOffset?:number};attemptId:string;snapshot:Snapshot;status:string;durationSeconds:number;remainingSeconds:number;signedPdfUrl:string|null;initialDocument?:unknown}){
 // The clock redraws itself only (ExamClock); this page, and the document editor in it, redraw once when time runs out.
 const[expired,setExpired]=useState(false);
 // Live exam: count down to the part's fixed server end time (see ExamClock).
 const deadlineAt=liveExam?.deadlineAt,serverOffset=liveExam?.serverOffset??0;const clockDeadline=useMemo(()=>deadlineAt?{at:deadlineAt,serverOffset}:undefined,[deadlineAt,serverOffset]);const router=useRouter();const[leaveOpen,setLeaveOpen]=useState(false);void durationSeconds;const[current,setCurrent]=useState(0);const canToggle=snapshot.question_toggle!==false;const[showQuestions,setShowQuestions]=useState(Boolean(snapshot.show_questions)||!canToggle);
 const questions=useMemo(()=>snapshot.questions??[],[snapshot.questions]);
 const catalogueHref=`/typing/word-efficiency/${snapshot.language.toLowerCase()==="hindi"?"hindi":"english"}`;const submitted=status==="submitted"||status==="completed";
 // Stable props, so the editor (a memo component) does not redraw when only this page does — e.g. on every tick of
 // the Live Exam page's clock around it.
 const onExpire=useCallback(()=>setExpired(true),[]);
 const submittedRef=useRef(liveExam?.onSubmitted);useEffect(()=>{submittedRef.current=liveExam?.onSubmitted});
 const afterSubmit=useCallback(()=>submittedRef.current?.(),[]);
 const toggleQuestions=useCallback(()=>setShowQuestions(value=>!value),[]);
 const onscreen=snapshot.delivery_method==="onscreen";
 const questionBar=useMemo(()=>onscreen?<QuestionBar questions={questions} current={current} onSelect={setCurrent} language={snapshot.language} collapsed={!showQuestions} onToggle={canToggle?toggleQuestions:undefined}/>:null,[onscreen,questions,current,snapshot.language,showQuestions,canToggle,toggleQuestions]);
 return <main className="h-dvh overflow-hidden bg-slate-100"><OtherAttemptWarning attemptId={attemptId} active={!submitted}/><header className="flex min-h-16 flex-wrap items-center justify-between gap-3 bg-slate-950 px-4 py-3 text-white"><div className="flex items-center gap-3">{!liveExam&&<BackButton href={catalogueHref} label="Exit" dark onNavigate={event=>{if(!submitted){event.preventDefault();setLeaveOpen(true)}}} />}<div><p className="text-xs font-black uppercase tracking-wider text-cyan-300">Word Efficiency</p><h1 className="font-black">{snapshot.title}</h1></div></div><div className="flex items-center gap-3"><FullscreenButton/>{!onscreen&&<button type="button" onClick={toggleQuestions} className="rounded-lg bg-white/10 px-3 py-2 text-sm font-black">{showQuestions?"Hide Questions":"Show Questions"}</button>}<span className="rounded-xl bg-white/10 px-3 py-2 text-sm font-black">{snapshot.maximum_marks} total marks</span><ExamClock remainingSeconds={remainingSeconds} deadline={clockDeadline} onExpire={onExpire} className="rounded-xl bg-white/10 px-4 py-2 font-mono text-xl font-black"/><span className="rounded-full bg-blue-600 px-3 py-1 text-xs font-black">{submitted?"Submitted":"Active"}</span><span id="word-submit-slot" className="flex items-center gap-2"/></div></header><div className={`grid h-[calc(100dvh-4rem)] min-h-0 ${showQuestions&&!onscreen?"lg:grid-cols-[minmax(150px,10%)_minmax(0,1fr)]":"grid-cols-1"}`}>{showQuestions&&!onscreen&&<aside className="min-h-0 overflow-y-auto border-r border-slate-200 bg-white p-4 sm:p-5 lg:p-2"><div className="rounded-2xl bg-blue-50 p-5"><h2 className="font-black">Question Paper PDF</h2>{signedPdfUrl&&<a href={signedPdfUrl} target="_blank" rel="noreferrer" className="mt-4 block rounded-xl bg-blue-700 px-4 py-3 text-center font-black text-white">Download Again</a>}</div></aside>}<RichDocumentEditor autoSubmit={expired} submitPortalId="word-submit-slot" documentLanguage={snapshot.language.toLowerCase()==="hindi"?"Hindi":"English (U.S.)"} submitLabel="Submit" afterSubmit={liveExam?afterSubmit:undefined} attemptId={attemptId} original={snapshot.working_matter} capabilities={snapshot.editor_capabilities} locked={submitted} initialDocument={initialDocument??startDocumentOf(snapshot.working_matter)} questionBar={questionBar}/></div><ConfirmDialog open={leaveOpen} title="Leave the test?" message="Your progress is saved automatically, but the timer keeps running while you are away." confirmLabel="Leave test" cancelLabel="Stay" onCancel={()=>setLeaveOpen(false)} onConfirm={()=>{setLeaveOpen(false);router.push(catalogueHref)}}/></main>
}
