'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileUp,
  Lock,
  Trash2,
} from 'lucide-react';
import {
  DELIVERABLE_FORMATS,
  LOD_LEVELS,
  LeadUploadCallbacks,
  LodLevel,
  MEP_DISCIPLINES,
  STRUCTURAL_DISCIPLINES,
  TYPOLOGIES,
  TenantPortfolioProject,
  Typology,
} from './types';

interface QuoteWizardProps {
  /** Recomenda-se passar `key={prefillProject?.id ?? 'default'}` ao montar o QuoteWizard. */
  prefillProject?: TenantPortfolioProject | null;
  onClearPrefill?: () => void;
  /**
   * Taxonomia oficial de disciplinas injetada pelo Core (`leads-store.ts`),
   * evitando duplicação de cadastros.
   */
  structuralDisciplines?: readonly string[];
  mepDisciplines?: readonly string[];
  callbacks: LeadUploadCallbacks;
}

const MAX_FILE_BYTES = 52_428_800; // 50 MB
const ALLOWED_EXTENSIONS = ['pdf', 'dwg', 'rvt', 'ifc'];

export function QuoteWizard({
  prefillProject,
  onClearPrefill,
  structuralDisciplines = STRUCTURAL_DISCIPLINES,
  mepDisciplines = MEP_DISCIPLINES,
  callbacks,
}: QuoteWizardProps) {
  const [step, setStep] = useState<number>(1);
  const [typology, setTypology] = useState<Typology>(
    prefillProject?.typology ?? 'Comercial/Empresarial'
  );
  const [areaSqm, setAreaSqm] = useState<string>(
    prefillProject && prefillProject.areaSqm !== null && prefillProject.areaSqm > 0
      ? String(prefillProject.areaSqm)
      : '2500'
  );
  const [lod, setLod] = useState<LodLevel>(prefillProject?.lod ?? 'LOD 350');
  const [referenceTitle, setReferenceTitle] = useState<string>(prefillProject?.title ?? '');
  const [disciplines, setDisciplines] = useState<string[]>(
    prefillProject?.disciplines?.length
      ? prefillProject.disciplines
      : [structuralDisciplines[0] || 'Concreto Armado', mepDisciplines[0] || 'Água Fria/Quente']
  );
  const [deliverables, setDeliverables] = useState<string[]>(
    prefillProject?.deliverables?.length
      ? prefillProject.deliverables
      : ['.RVT', '.IFC', 'Pranchas .PDF']
  );

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string>('');
  const [uploadProgress, setUploadProgress] = useState<number>(0);

  const [contactName, setContactName] = useState<string>('');
  const [companyName, setCompanyName] = useState<string>('');
  const [contactEmail, setContactEmail] = useState<string>('');
  const [contactPhone, setContactPhone] = useState<string>('');
  const [ndaRequested, setNdaRequested] = useState<boolean>(true);
  const [notes, setNotes] = useState<string>('');

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string>('');
  const [confirmedProtocol, setConfirmedProtocol] = useState<string>('');

  const toggleItem = (list: string[], setList: (v: string[]) => void, value: string) => {
    if (list.includes(value)) {
      if (list.length > 1) setList(list.filter((item) => item !== value));
    } else {
      setList([...list, value]);
    }
  };

  const handleFileChange = (file: File | undefined) => {
    setFileError('');
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setFileError('Formato não suportado. Envie arquivos .PDF, .DWG, .RVT ou .IFC.');
      return;
    }
    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      setFileError('O arquivo deve ter entre 1 byte e 50 MB.');
      return;
    }
    setSelectedFile(file);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const uploadBinaryToSignedUrl = (signedUrl: string, file: File): Promise<void> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', signedUrl, true);
      xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) {
          setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve();
        } else {
          reject(new Error(`Falha ao enviar arquivo ao Storage (HTTP ${xhr.status}).`));
        }
      };
      xhr.onerror = () => reject(new Error('Erro de rede durante o upload do anexo.'));
      xhr.ontimeout = () => reject(new Error('Tempo limite excedido ao enviar o arquivo.'));
      xhr.timeout = 180_000;
      xhr.send(file);
    });
  };

  const validateStep = (targetStep: number): boolean => {
    setSubmitError('');
    if (targetStep > 1) {
      const numArea = Number(areaSqm);
      if (!numArea || numArea <= 0 || numArea > 1000000) {
        setSubmitError('Informe uma área construída válida em m².');
        return false;
      }
    }
    if (targetStep > 2 && (disciplines.length === 0 || deliverables.length === 0)) {
      setSubmitError('Selecione pelo menos uma disciplina e um formato de entrega.');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (contactName.trim().length < 2 || companyName.trim().length < 2) {
      setSubmitError('Informe nome completo e escritório/construtora.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      setSubmitError('Informe um e-mail corporativo válido.');
      return;
    }
    if (contactPhone.trim().length < 6) {
      setSubmitError('Informe um telefone ou WhatsApp válido.');
      return;
    }

    setSubmitting(true);
    setUploadProgress(0);
    try {
      const res = await callbacks.createLeadAndUploadIntent(
        {
          typology,
          areaSqm: Number(areaSqm),
          lod,
          disciplines,
          deliverables,
          referenceProjectTitle: referenceTitle,
          contactName: contactName.trim(),
          companyName: companyName.trim(),
          contactEmail: contactEmail.trim(),
          contactPhone: contactPhone.trim(),
          ndaRequested,
          notes: notes.trim(),
        },
        selectedFile
          ? {
              fileName: selectedFile.name,
              fileSizeBytes: selectedFile.size,
              mimeType: selectedFile.type || 'application/octet-stream',
            }
          : undefined
      );

      if (selectedFile && res.uploadIntent) {
        await uploadBinaryToSignedUrl(res.uploadIntent.signedUploadUrl, selectedFile);
        await callbacks.confirmUpload(
          res.uploadIntent.intentId,
          res.uploadIntent.intentToken
        );
      }

      setConfirmedProtocol(res.protocol);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Erro ao registrar solicitação ou concluir upload.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetWizard = () => {
    setConfirmedProtocol('');
    setStep(1);
    setSelectedFile(null);
    setUploadProgress(0);
    setNotes('');
    onClearPrefill?.();
  };

  return (
    <section id="orcamento" className="py-20 bg-white border-t border-slate-200">
      <div className="max-w-5xl mx-auto px-6">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-medium tracking-wide text-sky-700 mb-2">
            Assistente de Pré-Orçamentação B2B
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">
            Solicite uma Proposta Técnica em 4 Etapas
          </h2>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            Especifique o escopo multidisciplinar e anexe opcionalmente arquivos de projeto (.PDF, .DWG, .RVT ou .IFC até 50 MB).
          </p>
        </div>

        <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-6 md:p-8">
          {confirmedProtocol ? (
            <div className="py-8 text-center max-w-lg mx-auto">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-4" />
              <h3 className="text-2xl font-bold text-slate-900">
                Solicitação Registrada com Sucesso
              </h3>
              <div className="mt-6 inline-block bg-white border border-slate-200 rounded-lg px-5 py-3">
                <span className="text-xs text-slate-500 block">Protocolo</span>
                <span className="font-mono text-lg font-bold text-slate-900">
                  {confirmedProtocol}
                </span>
              </div>
              {ndaRequested && (
                <p className="mt-4 text-xs text-slate-600 flex items-center justify-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-sky-700" />
                  Solicitação de NDA prévio registrada no atendimento.
                </p>
              )}
              <div className="mt-8">
                <button
                  type="button"
                  onClick={resetWizard}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                >
                  Iniciar Nova Cotação
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pb-6 mb-6 border-b border-slate-200">
                {[
                  { num: 1, label: '01. Tipologia & Porte' },
                  { num: 2, label: '02. Disciplinas & BIM' },
                  { num: 3, label: '03. Arquivos (50MB)' },
                  { num: 4, label: '04. Contato & NDA' },
                ].map((item) => (
                  <button
                    key={item.num}
                    type="button"
                    onClick={() => {
                      if (item.num < step || validateStep(item.num)) setStep(item.num);
                    }}
                    className={`px-3 py-2 text-left text-xs font-medium rounded-lg border transition-colors whitespace-nowrap truncate ${
                      step === item.num
                        ? 'bg-slate-900 text-white border-slate-900'
                        : step > item.num
                        ? 'bg-white text-slate-900 border-slate-300'
                        : 'bg-slate-100 text-slate-500 border-transparent'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {step === 1 && (
                <div className="space-y-6">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-2">
                      Tipologia do Empreendimento
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {TYPOLOGIES.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTypology(t)}
                          className={`py-2.5 px-4 text-sm font-medium rounded-lg border transition-colors ${
                            typology === t
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <label className="flex flex-col gap-1.5 text-xs">
                      <span className="font-semibold text-slate-700">
                        Área Construída Estimada (m²)
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={1000000}
                        required
                        value={areaSqm}
                        onChange={(e) => setAreaSqm(e.target.value)}
                        className="h-11 px-3.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                      />
                    </label>

                    <div className="flex flex-col gap-1.5 text-xs">
                      <span className="font-semibold text-slate-700">
                        Nível de Desenvolvimento (LOD)
                      </span>
                      <div className="grid grid-cols-2 gap-2.5 h-11">
                        {LOD_LEVELS.map((l) => (
                          <button
                            key={l}
                            type="button"
                            onClick={() => setLod(l)}
                            className={`text-sm font-mono font-medium rounded-lg border ${
                              lod === l
                                ? 'bg-sky-700 text-white border-sky-700'
                                : 'bg-white text-slate-700 border-slate-200'
                            }`}
                          >
                            {l}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <div>
                    <span className="block text-xs font-semibold text-slate-700 mb-2">
                      Estruturas
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {structuralDisciplines.map((disc) => (
                        <button
                          key={disc}
                          type="button"
                          onClick={() => toggleItem(disciplines, setDisciplines, disc)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
                            disciplines.includes(disc)
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {disc}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-slate-700 mb-2">
                      Instalações Prediais (MEP)
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {mepDisciplines.map((disc) => (
                        <button
                          key={disc}
                          type="button"
                          onClick={() => toggleItem(disciplines, setDisciplines, disc)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
                            disciplines.includes(disc)
                              ? 'bg-sky-700 text-white border-sky-700'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {disc}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-slate-700 mb-2">
                      Formatos de Entrega Requeridos
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {DELIVERABLE_FORMATS.map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => toggleItem(deliverables, setDeliverables, fmt)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
                            deliverables.includes(fmt)
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {fmt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl bg-white p-8 text-center cursor-pointer hover:border-sky-600 transition-colors">
                    <FileUp className="w-8 h-8 text-slate-400 mb-2" />
                    <span className="text-sm font-medium text-slate-900">
                      Selecionar arquivo técnico (enviado ao bucket privado após confirmação)
                    </span>
                    <span className="text-xs text-slate-500 mt-1">
                      .PDF, .DWG, .RVT ou .IFC (máximo 50 MB)
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.dwg,.rvt,.ifc"
                      className="sr-only"
                      onChange={(e) => handleFileChange(e.target.files?.[0])}
                    />
                  </label>

                  {fileError && <p className="text-xs text-red-600 font-medium">{fileError}</p>}

                  {selectedFile && (
                    <div className="flex items-center justify-between gap-4 px-4 py-3 bg-white border border-slate-200 rounded-lg text-xs">
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate">
                          {selectedFile.name}
                        </div>
                        <div className="text-slate-500 font-mono mt-0.5">
                          {formatFileSize(selectedFile.size)}
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label="Remover arquivo"
                        onClick={() => setSelectedFile(null)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {step === 4 && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="flex flex-col gap-1.5 text-xs">
                      <span className="font-semibold text-slate-700">Nome Completo *</span>
                      <input
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        className="h-11 px-3.5 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5 text-xs">
                      <span className="font-semibold text-slate-700">Escritório / Construtora *</span>
                      <input
                        type="text"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        className="h-11 px-3.5 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5 text-xs">
                      <span className="font-semibold text-slate-700">E-mail Corporativo *</span>
                      <input
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        className="h-11 px-3.5 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </label>
                    <label className="flex flex-col gap-1.5 text-xs">
                      <span className="font-semibold text-slate-700">Telefone / WhatsApp *</span>
                      <input
                        type="tel"
                        required
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        className="h-11 px-3.5 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </label>
                  </div>

                  <label className="flex flex-col gap-1.5 text-xs">
                    <span className="font-semibold text-slate-700">Observações Técnicas</span>
                    <textarea
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      maxLength={1000}
                      className="p-3.5 text-sm bg-white border border-slate-300 rounded-lg"
                    />
                  </label>

                  <label className="flex items-start gap-3 p-4 bg-white border border-slate-200 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ndaRequested}
                      onChange={(e) => setNdaRequested(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-slate-900"
                    />
                    <span className="text-xs text-slate-700 leading-relaxed">
                      <strong className="text-slate-900 block">
                        Solicitar assinatura prévia de NDA (Acordo de Confidencialidade)
                      </strong>
                      {referenceTitle ? `Projeto referência: ${referenceTitle}` : ''}
                    </span>
                  </label>

                  {submitting && selectedFile && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-mono text-slate-600">
                        <span>Enviando anexo para armazenamento privado...</span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-sky-700 transition-all"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {submitError && (
                <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {submitError}
                </div>
              )}

              <div className="mt-8 pt-5 border-t border-slate-200 flex items-center justify-between gap-4">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => s - 1)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Voltar
                  </button>
                ) : (
                  <div className="text-xs text-slate-500">
                    Etapa <span className="font-mono font-semibold">{step}</span> de 4
                  </div>
                )}

                {step < 4 ? (
                  <button
                    type="button"
                    onClick={() => {
                      const next = step + 1;
                      if (validateStep(next)) setStep(next);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg"
                  >
                    Continuar
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-sky-700 rounded-lg disabled:opacity-60"
                  >
                    {submitting ? 'Enviando...' : 'Enviar Solicitação de Orçamento'}
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
