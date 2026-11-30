import React, { useState } from 'react';
import { Minus, Plus, RefreshCw, PackagePlus, X, ShoppingBag } from 'lucide-react';
import { Product } from '../../types';
import { formatCurrency } from '../../utils/schedule';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onConfirm: (product: Product, includeVasilhame: boolean, quantity: number) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  onClose,
  onConfirm,
}) => {
  const [includeVasilhame, setIncludeVasilhame] = useState(false);
  const [quantity, setQuantity] = useState(1);

  if (!product) return null;

  const unitFinal = product.price + (includeVasilhame ? product.vasilhamePrice : 0);
  const total = unitFinal * quantity;

  const handleConfirm = () => {
    onConfirm(product, includeVasilhame, quantity);
    setIncludeVasilhame(false);
    setQuantity(1);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl animate-sheet max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative bg-[#F4F9FD] px-6 pt-5 pb-4 flex items-center gap-4 border-b border-sky-100">
          <img
            src={product.image}
            alt={`Galão ${product.name} ${product.volume}`}
            className="w-24 h-24 object-contain rounded-2xl bg-white p-1.5 shadow-sm shrink-0"
          />
          <div className="flex-1 min-w-0">
            {product.badge && (
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider bg-sky-100 text-[#06266F] px-2 py-0.5 rounded-full mb-1">
                {product.badge}
              </span>
            )}
            <h3 className="font-display text-xl font-extrabold text-[#06266F] leading-tight">
              {product.name}
            </h3>
            <p className="text-xs font-semibold text-sky-700 mt-0.5">
              Galão de Água Mineral · {product.volume}
            </p>
            <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">{product.description}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar"
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 text-slate-500 hover:text-slate-800 flex items-center justify-center shadow-xs cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
              Como deseja receber?
            </p>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setIncludeVasilhame(false)}
                className={`w-full text-left p-3.5 rounded-2xl border-2 transition flex items-center justify-between gap-3 cursor-pointer ${
                  !includeVasilhame
                    ? 'border-[#0099DB] bg-sky-50/70 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      !includeVasilhame ? 'bg-[#0099DB] text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <RefreshCw className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#06266F]">
                      Somente Recarga (Troca)
                    </p>
                    <p className="text-xs text-slate-500">
                      Você entrega seu galão vazio na troca
                    </p>
                  </div>
                </div>
                <span className="font-display font-extrabold text-base text-[#06266F] shrink-0">
                  {formatCurrency(product.price)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIncludeVasilhame(true)}
                className={`w-full text-left p-3.5 rounded-2xl border-2 transition flex items-center justify-between gap-3 cursor-pointer ${
                  includeVasilhame
                    ? 'border-[#0099DB] bg-sky-50/70 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      includeVasilhame ? 'bg-[#0099DB] text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <PackagePlus className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#06266F]">
                      Galão Completo (Com Vasilhame)
                    </p>
                    <p className="text-xs text-slate-500">
                      Não tenho vasilhame vazio (+ {formatCurrency(product.vasilhamePrice)})
                    </p>
                  </div>
                </div>
                <span className="font-display font-extrabold text-base text-[#06266F] shrink-0">
                  {formatCurrency(product.price + product.vasilhamePrice)}
                </span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between bg-slate-50 rounded-2xl p-3.5 border border-slate-200/70">
            <span className="text-sm font-bold text-[#06266F]">Quantidade</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-[#06266F] hover:bg-sky-50 active:scale-95 transition cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-display font-extrabold text-lg w-6 text-center text-[#06266F]">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="w-9 h-9 rounded-xl bg-[#06266F] text-white flex items-center justify-center hover:bg-[#09328E] active:scale-95 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 bg-white">
          <button
            type="button"
            onClick={handleConfirm}
            className="w-full bg-gradient-to-r from-[#06266F] to-[#0086C9] hover:brightness-110 active:scale-[0.99] transition text-white font-bold py-3.5 px-5 rounded-2xl shadow-lg shadow-sky-900/20 flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-2 text-sm">
              <ShoppingBag className="w-4 h-4" />
              Adicionar à sacola
            </span>
            <span className="font-display font-extrabold text-base">
              {formatCurrency(total)}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
