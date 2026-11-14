import React, { useRef } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Printer, Download, User } from 'lucide-react';
import { formatDate } from '../../utils/formatters';

export const IDCardModal = ({ isOpen, onClose, student, t }) => {
  const cardRef = useRef(null);

  if (!student) return null;

  const handlePrint = () => {
    window.print();
  };

  const primaryGuardian = student.guardians?.find(g => g.is_primary) || student.guardians?.[0];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t ? t('students.idCard') : 'Student ID Card'}
      subtitle={`${student.full_name_en} (${student.student_id})`}
      maxWidth="max-w-xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t ? t('common.cancel') : 'Close'}
          </Button>
          <Button variant="primary" icon={Printer} onClick={handlePrint}>
            {t ? t('students.printIdCard') : 'Print ID Card'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center justify-center py-4 print:p-0">
        {/* Printable ID Card Container */}
        <div 
          ref={cardRef} 
          id="printable-id-card"
          className="w-[340px] rounded-2xl bg-white border border-slate-300 shadow-xl overflow-hidden print:border-none print:shadow-none"
        >
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-emerald-900 text-white p-4 text-center relative overflow-hidden">
            <div className="flex items-center justify-center gap-2 mb-1">
              <img 
                src="/logos/mna-idm-logo-128.png" 
                alt="Logo" 
                className="w-10 h-10 object-contain drop-shadow" 
                onError={(e) => { e.target.style.display = 'none'; }}
              />
              <div className="text-left">
                <h4 className="text-xs font-bold leading-tight tracking-wide font-bangla">মৌলভী নাজির আহমেদ আইডিয়াল দাখিল মাদ্রাসা</h4>
                <p className="text-[9px] text-emerald-100 font-medium">Mowlavi Nazir Ahmed Ideal Dakhil Madrasha</p>
                <p className="text-[8px] text-emerald-200">EIIN: 135241 | Estd. 1994</p>
              </div>
            </div>
          </div>

          {/* Card Body */}
          <div className="p-4 flex flex-col items-center bg-white">
            {/* Student Photo */}
            <div className="w-24 h-28 rounded-xl border-2 border-emerald-600/30 overflow-hidden shadow-sm bg-slate-50 flex items-center justify-center mb-3">
              {student.photo_url ? (
                <img src={student.photo_url} alt={student.full_name_en} className="w-full h-full object-cover" />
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
                <span className="text-slate-500 font-medium">Class:</span>
                <span className="font-semibold text-slate-800">{student.class_name_en || '—'}</span>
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
                  <span className="text-slate-500 font-medium">Emergency:</span>
                  <span className="font-semibold text-slate-800">{primaryGuardian.phone_primary}</span>
                </div>
              )}
              {student.family_code && (
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Family Code:</span>
                  <span className="font-mono font-medium text-slate-700">{student.family_code}</span>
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
              If found, please return to Madrasha Office. Tel: +880-1700-000000
            </p>
          </div>
        </div>
      </div>
    </Modal>
  );
};
