export type ReportTarget='message'|'review'|'suggestion'|'event';
export type ReportReason='spam'|'harassment'|'misleading'|'privacy'|'other';
export type Report={id:string;target_kind:ReportTarget;target_id:string;reason:ReportReason;detail:string;status:'open'|'resolved';evidence:{body:string;title?:string;space?:string}|null;created_at:string};
export type StoredReport=Report&{reporter_id:string;subject_id:string;evidence_expires_at:string};
export type Decision={id:string;report_id:string;subject_id:string;action:'dismiss'|'hide'|'restore'|'warn'|'mute'|'suspend';reason:string;expires_at:string|null;created_at:string};
export type Appeal={id:string;decision_id:string;author_id:string;body:string;status:'open'|'upheld'|'overturned';response:string|null;created_at:string;action?:string;reason?:string};
