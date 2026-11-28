import React, { useState, useRef } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Printer, Download, GraduationCap, Award, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { formatDate } from '../../utils/formatters';
import { downloadCardPdf, printCard } from '../../utils/idCardPdf';
import { getAssetUrl } from '../../services/api';

export const TeacherIDCardModal = ({ isOpen, onClose, teacher, t }) => {
  const cardRef = useRef(null);
  const [cardSide, setCardSide] = useState('front'); // 'front' | 'back' | 'both'
  const [downloading, setDownloading] = useState(false);

  if (!teacher) return null;

  const handlePrint = () => {
    const title = `${teacher.full_name_en} - Faculty ID Card (${cardSide.toUpperCase()})`;
    printCard(cardRef.current || 'printable-teacher-id-card', title);
  };

  const handleDownloadPdf = async () => {
    try {
      setDownloading(true);
      const filename = `MNA_IDM_Teacher_ID_${teacher.teacher_id}_${cardSide}`;
      await downloadCardPdf(cardRef.current || 'printable-teacher-id-card', filename, {
        orientation: cardSide === 'both' ? 'landscape' : 'portrait'
      });
    } catch (err) {
      console.error('Failed to generate PDF:', err);
      alert('Could not generate PDF: ' + err.message);
    } finally {
      setDownloading(false);
    }
  };

  const renderFrontCard = () => (
    <div className="w-[340px] rounded-2xl bg-white border border-slate-300 shadow-xl overflow-hidden flex flex-col justify-between min-h-[520px] transition-all">
      {/* Executive Header Banner */}
      <div className="bg-gradient-to-r from-slate-950 via-emerald-950 to-slate-900 text-white p-4 text-center relative overflow-hidden border-b-2 border-amber-500/80">
        {/* Background decorative watermark */}
        <div className="absolute -right-6 -bottom-6 opacity-10 pointer-events-none">
          <ShieldCheck className="w-32 h-32 text-amber-300" />
        </div>

        <div className="flex items-center justify-center gap-2.5 mb-1 relative z-10">
          <img 
            src="/logos/mna-idm-logo-128.png" 
            alt="Logo" 
            className="w-11 h-11 object-contain drop-shadow" 
            onError={(e) => { e.target.style.display = 'none'; }}
          />
          <div className="text-left">
            <h4 className="text-xs font-bold leading-tight tracking-wide font-bangla text-amber-300">
              মৌলভী নাজির আহমেদ আইডিয়াল দাখিল মাদ্রাসা
            </h4>
            <p className="text-[9px] text-slate-200 font-medium tracking-tight">
              Mowlavi Nazir Ahmed Ideal Dakhil Madrasha
            </p>
            <p className="text-[8px] text-emerald-300/90 font-mono">
              EIIN: 131835 | Estd. 1994
            </p>
          </div>
        </div>

        {/* Golden Badge Ribbon */}
        <div className="mt-2 inline-flex items-center gap-1.5 bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 text-slate-950 px-3 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest shadow-xs">
          <Award className="w-3 h-3 text-slate-950" />
          FACULTY & TEACHER CREDENTIAL
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 flex flex-col items-center bg-white flex-1">
        {/* Teacher Photo with Executive Double Ring Border */}
        <div className="relative mb-3">
          <div className="w-24 h-28 rounded-xl border-2 border-amber-500/60 p-0.5 bg-slate-50 shadow-md">
            <div className="w-full h-full rounded-lg overflow-hidden flex items-center justify-center bg-emerald-50">
              {teacher.photo_url ? (
                <img src={getAssetUrl(teacher.photo_url)} alt={teacher.full_name_en} className="w-full h-full object-cover" />
              ) : (
                <GraduationCap className="w-12 h-12 text-emerald-800" />
              )}
            </div>
          </div>
          <span className="absolute -bottom-1 -right-1 bg-emerald-700 text-white rounded-full p-1 shadow">
            <CheckCircle2 className="w-3.5 h-3.5" />
          </span>
        </div>

        {/* Names */}
        <h3 className="text-sm font-bold text-slate-900 text-center font-bangla leading-snug">
          {teacher.full_name_bn}
        </h3>
        <p className="text-xs font-bold text-emerald-900 text-center tracking-tight">
          {teacher.full_name_en}
        </p>

        {/* Designation & Faculty */}
        <div className="text-center my-1.5">
          <p className="text-[11px] font-bold text-slate-800">
            {teacher.designation}
          </p>
          <p className="text-[10px] text-emerald-700 font-medium">
            {teacher.faculty_name}
          </p>
        </div>

        {/* Teacher ID Tag */}
        <div className="inline-block bg-slate-900 text-amber-400 text-[10px] font-mono font-bold px-3 py-0.5 rounded-md mb-2.5 shadow-2xs">
          ID: {teacher.teacher_id}
        </div>

        {/* Details Grid */}
        <div className="w-full bg-slate-50 rounded-xl p-2.5 text-[11px] space-y-1.5 border border-slate-200/70">
          <div className="flex justify-between">
            <span className="text-slate-500 font-medium">Specialization:</span>
            <span className="font-semibold text-slate-800 truncate max-w-[170px]" title={teacher.subject_specialization}>
              {teacher.subject_specialization || 'Islamic Studies'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 font-medium">Blood Group:</span>
            <span className="font-bold text-rose-600">{teacher.blood_group || 'O+'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 font-medium">Official Contact:</span>
            <span className="font-mono font-semibold text-slate-800">{teacher.phone}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 font-medium">Joining Date:</span>
            <span className="font-semibold text-slate-800">{formatDate(teacher.joining_date)}</span>
          </div>
        </div>

        {/* Bottom Signature & Verification Seal */}
        <div className="w-full flex items-end justify-between mt-3 pt-2 border-t border-dashed border-slate-200">
          {/* Digital Verification Barcode */}
          <div className="text-left">
            <div className="h-5 flex items-center gap-[1.5px] opacity-85">
              <span className="w-1.5 h-full bg-slate-900 inline-block"></span>
              <span className="w-0.5 h-full bg-slate-900 inline-block"></span>
              <span className="w-2 h-full bg-slate-900 inline-block"></span>
              <span className="w-0.5 h-full bg-slate-900 inline-block"></span>
              <span className="w-1 h-full bg-slate-900 inline-block"></span>
              <span className="w-2.5 h-full bg-slate-900 inline-block"></span>
              <span className="w-0.5 h-full bg-slate-900 inline-block"></span>
              <span className="w-1.5 h-full bg-slate-900 inline-block"></span>
            </div>
            <span className="text-[7.5px] font-mono text-slate-400 block mt-0.5">AUTH FACULTY ID</span>
          </div>

          {/* Principal / Board Signature */}
          <div className="text-center">
            <div className="w-20 border-b border-slate-400 pb-0.5 mb-0.5">
              <span className="text-[9px] italic font-serif text-slate-700">Abdul Halim</span>
            </div>
            <span className="text-[7.5px] font-bold text-slate-500 uppercase tracking-wider block">
              Principal & Vice Principal
            </span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-slate-950 text-slate-300 py-1 px-3 text-center border-t border-slate-800">
        <p className="text-[8px] tracking-wide">
          MNA-IDM Campus Complex • Tel: +880 1711-223344 • EIIN: 131835
        </p>
      </div>
    </div>
  );

  const renderBackCard = () => (
    <div className="w-[340px] rounded-2xl bg-slate-50 border border-slate-300 shadow-xl overflow-hidden flex flex-col justify-between min-h-[520px] p-4 transition-all">
      {/* Header */}
      <div className="text-center pb-3 border-b border-slate-200">
        <div className="flex items-center justify-center gap-2 mb-1">
          <img 
            src="/logos/mna-idm-logo-128.png" 
            alt="Logo" 
            className="w-8 h-8 object-contain" 
            onError={(e) => { e.target.style.display = 'none'; }}
          />
          <div className="text-left">
            <h4 className="text-[11px] font-bold text-slate-900 font-bangla">
              মৌলভী নাজির আহমেদ আইডিয়াল দাখিল মাদ্রাসা
            </h4>
            <p className="text-[8px] text-slate-500 font-mono">
              Faculty & Academic Staff Credential
            </p>
          </div>
        </div>
      </div>

      {/* Instructions and Guidelines */}
      <div className="space-y-2.5 text-[10px] text-slate-600 my-auto py-2">
        <div className="p-2.5 bg-white rounded-xl border border-slate-200/80 space-y-1">
          <h5 className="font-bold text-slate-900 text-[10.5px]">Terms & Conditions:</h5>
          <ul className="list-disc pl-3.5 space-y-1 text-slate-600 text-[9.5px]">
            <li>This card certifies the holder as authorized teaching faculty of MNA-IDM.</li>
            <li>This card is non-transferable and must be carried during all institutional duties and Board Examinations.</li>
            <li>Loss of this card must be immediately reported to the Principal's Administrative Office.</li>
          </ul>
        </div>

        {/* Institutional Address */}
        <div className="p-2.5 bg-white rounded-xl border border-slate-200/80 text-[9.5px] space-y-1">
          <span className="font-bold text-slate-800 block">Campus Address:</span>
          <p className="text-slate-600">
            MNA-IDM Complex, Madrasah Road, Ideal Campus Area.
          </p>
          <p className="font-mono text-emerald-800 font-semibold">
            EIIN: 131835 | Code: MNA-IDM
          </p>
        </div>

        {/* Emergency Return Notice */}
        <div className="p-2.5 bg-amber-50/70 border border-amber-200 rounded-xl text-[9.5px] text-amber-950">
          <p className="font-bold mb-0.5">If found, please return to:</p>
          <p>Office of the Principal, MNA-IDM</p>
          <p className="font-mono font-bold mt-0.5">Hotline: +880 1711-223344</p>
        </div>
      </div>

      {/* Bottom Verification QR / Code */}
      <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-[9px] text-slate-500">
        <div className="space-y-0.5">
          <span className="block font-bold text-slate-700">Official Validity:</span>
          <span className="font-mono text-emerald-800 font-semibold">Academic Session 2026</span>
        </div>

        <div className="text-right">
          <span className="font-mono text-[9px] font-bold text-slate-800 block">
            {teacher.teacher_id}
          </span>
          <span className="text-[8px] text-slate-400">Security Encrypted</span>
        </div>
      </div>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t ? t('teachers.facultyIdCard') || 'Teacher & Faculty ID Card' : 'Teacher & Faculty ID Card'}
      subtitle={`${teacher.full_name_en} (${teacher.teacher_id})`}
      maxWidth={cardSide === 'both' ? 'max-w-4xl' : 'max-w-xl'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t ? t('common.cancel') : 'Close'}
          </Button>
          <Button
            variant="secondary"
            icon={Download}
            loading={downloading}
            onClick={handleDownloadPdf}
          >
            Download High-Res PDF
          </Button>
          <Button variant="primary" icon={Printer} onClick={handlePrint}>
            {t ? t('students.printIdCard') || 'Print ID Card' : 'Print ID Card'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center justify-center py-2 print:p-0">
        {/* Front / Back / Both Toggle Selector */}
        <div className="flex items-center gap-2 mb-4 bg-slate-100 p-1 rounded-xl text-xs font-semibold print:hidden">
          <button
            type="button"
            onClick={() => setCardSide('front')}
            className={`px-3.5 py-1.5 rounded-lg transition-all ${
              cardSide === 'front'
                ? 'bg-white text-emerald-950 font-bold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Front Side (সম্মুখভাগ)
          </button>
          <button
            type="button"
            onClick={() => setCardSide('back')}
            className={`px-3.5 py-1.5 rounded-lg transition-all ${
              cardSide === 'back'
                ? 'bg-white text-emerald-950 font-bold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Back Side (বিপরীতভাগ)
          </button>
          <button
            type="button"
            onClick={() => setCardSide('both')}
            className={`px-3.5 py-1.5 rounded-lg transition-all ${
              cardSide === 'both'
                ? 'bg-white text-emerald-950 font-bold shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Both Sides (উভয় পাশ)
          </button>
        </div>

        {/* Printable Teacher ID Card Container */}
        <div 
          ref={cardRef} 
          id="printable-teacher-id-card"
          className="printable-card-target transition-all"
        >
          {cardSide === 'front' && renderFrontCard()}
          {cardSide === 'back' && renderBackCard()}
          {cardSide === 'both' && (
            <div className="flex flex-col md:flex-row items-center justify-center gap-5 p-2 bg-transparent">
              {renderFrontCard()}
              {renderBackCard()}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
