import React, { useState } from 'react';
import { Globe, Plus, X } from 'lucide-react';
import { audioEngine } from '../game/audio';
import {
  ImportedStudioGame,
  STUDIO_ACCENT_STYLES,
  StudioAccent,
  StudioCategory,
  isValidSafeGameUrl,
} from '../studio/catalog';

interface ImportGameModalProps {
  onImport: (game: ImportedStudioGame) => void;
  onClose: () => void;
}

const CATEGORIES: StudioCategory[] = ['Bulmaca', 'Strateji', 'Arcade', 'Kart', 'Diğer'];
const ACCENTS: StudioAccent[] = ['pink', 'indigo', 'amber', 'emerald', 'sky'];

export function ImportGameModal({ onImport, onClose }: ImportGameModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<StudioCategory>('Bulmaca');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [accent, setAccent] = useState<StudioAccent>('pink');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanUrl = url.trim();
    const cleanDesc = description.trim();

    if (cleanTitle.length < 2 || cleanTitle.length > 40) {
      setError('Oyun adı 2 ile 40 karakter arasında olmalıdır.');
      audioEngine.playInvalid();
      return;
    }

    if (!isValidSafeGameUrl(cleanUrl)) {
      setError('Geçerli bir https:// veya http:// oyun bağlantısı girmelisin.');
      audioEngine.playInvalid();
      return;
    }

    const newGame: ImportedStudioGame = {
      id: `custom_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      title: cleanTitle,
      category,
      description:
        cleanDesc || 'Lexigard Play stüdyo kütüphanesine aktarılan özel web oyunu.',
      url: cleanUrl,
      accent,
      addedAt: Date.now(),
    };

    audioEngine.playBuy();
    onImport(newGame);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06070D]/85 p-4 backdrop-blur-md">
      <div className="w-full max-w-[540px] rounded-2xl border border-white/12 bg-[#111422] p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F472B6]">
              <Globe className="h-4 w-4" />
              Lexigard Play Stüdyo Yönetimi
            </div>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-white">
              Stüdyoya Oyun Aktar
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:border-white/25 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm text-slate-400">
          Diğer projelerindeki web oyunlarının bağlantısını ekleyerek doğrudan Lexigard Play oyun
          kataloğunda yayınlayabilir ve stüdyo oynatıcısında açabilirsin.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="game-title" className="block text-xs font-semibold text-slate-300">
              Oyun Adı
            </label>
            <input
              id="game-title"
              type="text"
              maxLength={40}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError(null);
              }}
              placeholder="Örn: Kelime Avcısı, Uzay Savunması..."
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#0B0D17] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#EC4899] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="game-cat" className="block text-xs font-semibold text-slate-300">
                Kategori
              </label>
              <select
                id="game-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as StudioCategory)}
                className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#0B0D17] px-3 py-2.5 text-sm text-white focus:border-[#EC4899] focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-300">Kart Teması</span>
              <div className="mt-2 flex items-center gap-2.5">
                {ACCENTS.map((ac) => (
                  <button
                    key={ac}
                    type="button"
                    aria-label={STUDIO_ACCENT_STYLES[ac].label}
                    onClick={() => setAccent(ac)}
                    className={`h-7 w-7 rounded-lg transition-transform cursor-pointer ${
                      STUDIO_ACCENT_STYLES[ac].swatch
                    } ${accent === ac ? 'scale-110 ring-2 ring-white' : 'opacity-65 hover:opacity-100'}`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="game-url" className="block text-xs font-semibold text-slate-300">
              Oyun Bağlantısı (URL)
            </label>
            <input
              id="game-url"
              type="url"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setError(null);
              }}
              placeholder="https://oyun-adresi.example.com"
              className="mt-1.5 w-full rounded-lg border border-white/12 bg-[#0B0D17] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#EC4899] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="game-desc" className="block text-xs font-semibold text-slate-300">
              Kısa Açıklama
            </label>
            <textarea
              id="game-desc"
              rows={2}
              maxLength={140}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Oyunun türünü ve temel mekaniğini kısaca anlat..."
              className="mt-1.5 w-full resize-none rounded-lg border border-white/12 bg-[#0B0D17] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#EC4899] focus:outline-none"
            />
          </div>

          {error ? <p className="text-xs font-medium text-rose-400">{error}</p> : null}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/12 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:border-white/25 hover:text-white cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#6D4AFF] via-[#EC4899] to-[#F59E0B] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:brightness-110 whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Kataloğa Ekle
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
