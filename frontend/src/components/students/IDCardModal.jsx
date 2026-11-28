import React, { useState, useRef } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Printer, Download, User } from 'lucide-react';
import { formatDate } from '../../utils/formatters';
import { downloadCardPdf, printCard } from '../../utils/idCardPdf';
import { getAssetUrl } from '../../services/api';

export const IDCardModal = ({ isOpen, onClose, student, t }) => {
  const cardRef = useRef(null);
  const [cardSide, setCardSide] = useState('front'); // 'front' | 'back' | 'both'
  const [downloading, setDownloading] = useState(false);

  if (!student) return null;

  const handlePrint = () => {
    const title = `${student.full_name_en} - Student ID Card (${cardSide.toUpperCase()})`;
    printCard(cardRef.current || 'printable-id-card', title);
  };

  const handleDownloadPdf = async () => {
    try {
      setDownloading(true);
      const filename = `MNA_IDM_Student_ID_${student.student_id}_${cardSide}`;
      await downloadCardPdf(cardRef.current || 'printable-id-card', filename, {
        orientation: cardSide === 'both' ? 'landscape' : 'portrait'
      });
    } catch (err) {
      console.error('Failed to generate PDF:', err);
      alert('Could not generate PDF: ' + err.message);
    } finally {
      setDownloading(false);
    }
  };

  const primaryGuardian = student.guardians?.find(g => g.is_primary) || student.guardians?.[0];

  const renderFrontCard = () => (
    <div className="w-[340px] rounded-2xl bg-white border border-slate-300 shadow-xl overflow-hidden flex flex-col justify-between min-h-[520px] transition-all">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-emerald-900 text-white p-4 text-center relative overflow-hidden border-b-2 border-emerald-500">
        <div className="flex items-center justify-center gap-2 mb-1">
          <img 
            src="/logos/mna-idm-logo-128.png" 
            alt="Logo" 
            className="w-10 h-10 object-contain drop-shadow" 
            onError={(e) => { e.target.style.display = 'none'; }}
          />
          <div className="text-left">
            <h4 className="text-xs font-bold leading-tight tracking-wide font-bangla text-emerald-100">
              মৌলভী নাজির আহমেদ আইডিয়াল দাখিল মাদ্রাসা
            </h4>
            <p className="text-[9px] text-emerald-200 font-medium">Mowlavi Nazir Ahmed Ideal Dakhil Madrasha</p>
            <p className="text-[8px] text-emerald-300 font-mono">EIIN: 131835 | Estd. 1994</p>
          </div>
        </div>

        <div className="mt-1.5 inline-block bg-white/20 text-white px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider">
          STUDENT IDENTITY CARD / শিক্ষার্থী পরিচয়পত্র
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 flex flex-col items-center bg-white flex-1">
        {/* Student Photo */}
        <div className="w-24 h-28 rounded-xl border-2 border-emerald-600/40 overflow-hidden shadow-sm bg-slate-50 flex items-center justify-center mb-3">
          {student.photo_url ? (
            <img src={getAssetUrl(student.photo_url)} alt={student.full_name_en} className="w-full h-full object-cover" />
          ) : (
            <User className="w-12 h-12 text-slate-300" />
          )}
        </div>

        {/* Names */}
        <h3 className="text-sm font-bold text-slate-900 text-center font-bangla leading-snug">
          {student.full_name_bn}
        </h3>
        <p className="text-xs font-semibold text-emerald-800 text-center tracking-tight mb-2">
          {student.full_name_en}
        </p>

        {/* ID Badge */}
        <div className="inline-block bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-mono font-bold px-3 py-0.5 rounded-full mb-3">
          ID: {student.student_id}
        </div>

        {/* Details Grid */}
        <div className="w-full bg-slate-50 rounded-xl p-2.5 text-[11px] space-y-1.5 border border-slate-200/60">
          <div className="flex justify-between">
            <span className="text-slate-500 font-medium">Class / Program:</span>
            <span className="font-semibold text-slate-800">{student.class_name_bn || student.class_name_en || '—'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 font-medium">Blood Group:</span>
            <span className="font-bold text-rose-600">{student.blood_group || 'N/A'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 font-medium">Date of Birth:</span>
            <span className="font-semibold text-slate-800">{formatDate(student.date_of_birth)}</span>
          </div>
          {primaryGuardian && (
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">Emergency Contact:</span>
              <span className="font-semibold text-slate-800 font-mono">{primaryGuardian.phone_primary}</span>
            </div>
          )}
          {student.family_code && (
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">Family Account:</span>
              <span className="font-mono font-medium text-emerald-800">{student.family_code}</span>
            </div>
          )}
        </div>

        {/* Signature & Barcode area */}
        <div className="w-full flex items-end justify-between mt-4 pt-2 border-t border-dashed border-slate-200">
          {/* Barcode Mock */}
          <div className="text-left">
            <div className="h-6 flex items-center gap-[1.5px] opacity-80">
              <span className="w-1 h-full bg-slate-900 inline-block"></span>
              <span className="w-0.5 h-full bg-slate-900 inline-block"></span>
              <span className="w-1.5 h-full bg-slate-900 inline-block"></span>
              <span className="w-0.5 h-full bg-slate-900 inline-block"></span>
              <span className="w-1 h-full bg-slate-900 inline-block"></span>
              <span className="w-2 h-full bg-slate-900 inline-block"></span>
              <span className="w-0.5 h-full bg-slate-900 inline-block"></span>
              <span className="w-1 h-full bg-slate-900 inline-block"></span>
              <span className="w-1.5 h-full bg-slate-900 inline-block"></span>
            </div>
            <span className="text-[8px] font-mono text-slate-400">VERIFIED STUDENT</span>
          </div>

          {/* Principal Signature */}
          <div className="text-center">
            <div className="w-20 border-b border-slate-400 pb-0.5 mb-0.5">
              <span className="text-[9px] italic font-serif text-slate-600">Abdul Halim</span>
            </div>
            <span className="text-[8px] font-semibold text-slate-500 uppercase tracking-wider block">Principal</span>
          </div>
        </div>
      </div>

      {/* Footer Bar */}
      <div className="bg-slate-100 py-1.5 px-3 text-center border-t border-slate-200">
        <p className="text-[8px] text-slate-500">
          If found, please return to Madrasha Office. Tel: +880 1711-223344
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
              Student Institutional Pass & Emergency Card
            </p>
          </div>
        </div>
      </div>

      {/* Instructions and Guidelines */}
      <div className="space-y-2.5 text-[10px] text-slate-600 my-auto py-2">
        <div className="p-2.5 bg-white rounded-xl border border-slate-200/80 space-y-1">
          <h5 className="font-bold text-slate-900 text-[10.5px]">Rules & Directives:</h5>
          <ul className="list-disc pl-3.5 space-y-1 text-slate-600 text-[9.5px]">
            <li>Student must carry this identity card inside campus and examination hall.</li>
            <li>This card is non-transferable and remains property of MNA-IDM.</li>
            <li>In case of loss or damage, inform the academic administrative branch immediately.</li>
          </ul>
        </div>

        {/* Primary Guardian & Address */}
        {primaryGuardian && (
          <div className="p-2.5 bg-white rounded-xl border border-slate-200/80 text-[9.5px] space-y-1">
            <span className="font-bold text-slate-800 block">Authorized Guardian:</span>
            <p className="text-slate-700 font-semibold">{primaryGuardian.full_name_bn || primaryGuardian.full_name_en} ({primaryGuardian.relationship})</p>
            <p className="font-mono text-emerald-800 font-bold">Contact: {primaryGuardian.phone_primary}</p>
            {student.present_address && (
              <p className="text-slate-500 text-[9px] mt-0.5 truncate">Address: {student.present_address}</p>
            )}
          </div>
        )}

        {/* Institutional Return Notice */}
        <div className="p-2.5 bg-emerald-50/80 border border-emerald-200 rounded-xl text-[9.5px] text-emerald-950">
          <p className="font-bold mb-0.5">Return Address (If found):</p>
          <p>MNA-IDM Campus, Madrasha Complex, Dhaka.</p>
          <p className="font-mono font-bold mt-0.5">Hotline: +880 1711-223344</p>
        </div>
      </div>

      {/* Bottom Verification QR / Code */}
      <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-[9px] text-slate-500">
        <div className="space-y-0.5">
          <span className="block font-bold text-slate-700">Valid Session:</span>
          <span className="font-mono text-emerald-800 font-semibold">2026 - 2027</span>
        </div>

        <div className="text-right">
          <span className="font-mono text-[9px] font-bold text-slate-800 block">
            {student.student_id}
          </span>
          <span className="text-[8px] text-slate-400">Barcode Encrypted</span>
        </div>
      </div>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t ? t('students.idCard') || 'Student ID Card' : 'Student ID Card'}
      subtitle={`${student.full_name_en} (${student.student_id})`}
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

        {/* Printable Student ID Card Container */}
        <div 
          ref={cardRef} 
          id="printable-id-card"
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
