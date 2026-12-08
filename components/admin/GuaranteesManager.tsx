'use client';

import React, { useState } from 'react';
import { Pencil, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { GuaranteeIconKey, GuaranteeItem } from '@/lib/types';
import { deleteGuaranteeAdmin, saveGuaranteeAdmin } from '@/lib/firebase';

interface GuaranteesManagerProps {
  guarantees: GuaranteeItem[];
  onRefresh: () => Promise<void>;
  onFeedback: (msg: string) => void;
}

const EMPTY_GUARANTEE: Omit<GuaranteeItem, 'createdAt' | 'updatedAt'> = {
  id: '',
  displayOrder: 1,
  title: '',
  description: '',
  legalBasis: '',
  iconKey: 'shield',
  authorizationVerified: false,
  published: false,
};

export function GuaranteesManager({
  guarantees,
  onRefresh,
  onFeedback,
}: GuaranteesManagerProps) {
  const [editing, setEditing] = useState<Omit<GuaranteeItem, 'createdAt' | 'updatedAt'> | null>(
    null
  );
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    onFeedback('');
    try {
      await saveGuaranteeAdmin(editing, isNew);
      setEditing(null);
      await onRefresh();
      onFeedback('Garantia institucional salva com sucesso.');
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Erro ao salvar garantia.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    onFeedback('');
    try {
      await deleteGuaranteeAdmin(id);
      await onRefresh();
      onFeedback('Garantia removida.');
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Erro ao excluir garantia.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-sky-700" />
              Garantias Contratuais, NDA &amp; Compliance
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Apenas itens marcados como <strong>Publicado</strong> e com{' '}
              <strong>Comprovação Jurídica Verificada</strong> aparecem no site público.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditing({ ...EMPTY_GUARANTEE, displayOrder: guarantees.length + 1 });
              setIsNew(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /> Nova Garantia
          </button>
        </div>

        {guarantees.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Nenhuma garantia cadastrada no Firestore ainda. Use o botão de sincronização na Visão Geral ou crie manualmente.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-6">
            {guarantees.map((g) => {
              const isPublicActive = g.published && g.authorizationVerified;
              return (
                <div
                  key={g.id}
                  className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono-tabular font-semibold text-sky-700">
                        Ordem #{g.displayOrder}
                      </span>
                      <span
                        className={`font-medium ${
                          isPublicActive ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {isPublicActive
                          ? 'Ativa no Site Público'
                          : g.published
                          ? 'Bloqueada (Falta Verificação)'
                          : 'Rascunho Interno'}
                      </span>
                    </div>
                    <h3 className="font-display text-sm font-bold text-slate-900 mt-2">
                      {g.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                      {g.description}
                    </p>
                    {g.legalBasis && (
                      <div className="mt-2 text-[11px] font-mono-tabular text-slate-500">
                        Base legal: {g.legalBasis}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between text-xs">
                    <span className="text-slate-600">
                      Verificação:{' '}
                      <strong>{g.authorizationVerified ? 'Comprovada' : 'Pendente'}</strong>
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Editar ${g.title}`}
                        onClick={() => {
                          setEditing({ ...g });
                          setIsNew(false);
                        }}
                        className="p-1.5 text-slate-600 hover:text-slate-900 rounded"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Excluir ${g.title}`}
                        onClick={() => handleDelete(g.id)}
                        className="p-1.5 text-slate-500 hover:text-red-600 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="w-full max-w-xl bg-white border border-slate-200 rounded-xl overflow-hidden my-auto"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {isNew ? 'Nova Garantia Institucional' : 'Editar Garantia'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="font-semibold text-slate-700">Título *</span>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={140}
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    className="h-10 px-3 border border-slate-300 rounded-lg"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Ordem</span>
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={editing.displayOrder}
                    onChange={(e) =>
                      setEditing({ ...editing, displayOrder: Number(e.target.value) })
                    }
                    className="h-10 px-3 font-mono-tabular border border-slate-300 rounded-lg"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-semibold text-slate-700">Descrição Contratual *</span>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  maxLength={500}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="p-3 border border-slate-300 rounded-lg"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Amparo Legal / Registro</span>
                  <input
                    type="text"
                    maxLength={160}
                    value={editing.legalBasis}
                    onChange={(e) => setEditing({ ...editing, legalBasis: e.target.value })}
                    placeholder="Ex: Lei 9.609/1998 e Código Civil"
                    className="h-10 px-3 border border-slate-300 rounded-lg"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-semibold text-slate-700">Ícone</span>
                  <select
                    value={editing.iconKey}
                    onChange={(e) =>
                      setEditing({ ...editing, iconKey: e.target.value as GuaranteeIconKey })
                    }
                    className="h-10 px-3 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="lock">Cadeado (Sigilo / NDA)</option>
                    <option value="layers">Camadas (White-Label / BIM)</option>
                    <option value="shield">Escudo (ART / CREA)</option>
                    <option value="filecheck">Documento Verificado (LGPD)</option>
                  </select>
                </label>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.authorizationVerified}
                    onChange={(e) =>
                      setEditing({ ...editing, authorizationVerified: e.target.checked })
                    }
                    className="h-4 w-4 accent-slate-900"
                  />
                  <span className="font-medium text-slate-800">
                    Comprovação documental e autorização jurídica verificadas
                  </span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.published}
                    onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
                    className="h-4 w-4 accent-slate-900"
                  />
                  <span className="font-medium text-slate-800">Publicar no Site Público</span>
                </label>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60"
              >
                {saving ? 'Salvando...' : 'Salvar Garantia'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
