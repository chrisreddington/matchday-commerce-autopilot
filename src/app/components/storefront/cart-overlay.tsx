"use client";

import { formatMinorUnits } from "@/lib/campaigns";
import type { Campaign } from "@/lib/campaigns";
import type { Product } from "@/lib/products";

export type CartOverlayItem = {
  product: Product;
  quantity: number;
};

export function CartOverlay({
  activeCampaign,
  cartItems,
  cartTotalMinor,
  checkoutEmail,
  checkoutName,
  eligibilityMessage,
  isEligible,
  isOpen,
  orderName,
  selectedContextLabel,
  onCheckoutEmailChange,
  onCheckoutNameChange,
  onClose,
  onPlaceOrder,
}: {
  activeCampaign: Campaign | null;
  cartItems: readonly CartOverlayItem[];
  cartTotalMinor: number;
  checkoutEmail: string;
  checkoutName: string;
  eligibilityMessage: string;
  isEligible: boolean;
  isOpen: boolean;
  orderName: string;
  selectedContextLabel: string;
  onCheckoutEmailChange: (value: string) => void;
  onCheckoutNameChange: (value: string) => void;
  onClose: () => void;
  onPlaceOrder: () => void;
}) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[80] flex justify-end bg-[#030403]/72 p-3 backdrop-blur-md sm:p-5">
      <button
        aria-label="Close bag"
        className="absolute inset-0 cursor-default"
        type="button"
        onClick={onClose}
      />
      <section
        aria-labelledby="cart-overlay-title"
        aria-modal="true"
        className="matchday-panel relative z-10 flex max-h-[calc(100vh-1.5rem)] w-full max-w-[28rem] flex-col overflow-hidden p-0 shadow-[0_30px_90px_rgba(0,0,0,0.42)] sm:max-h-[calc(100vh-2.5rem)]"
        role="dialog"
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/12 p-5">
          <div>
            <p className="matchday-eyebrow">Header bag</p>
            <h2 className="mt-2 text-2xl font-black" id="cart-overlay-title">
              Your bag
            </h2>
          </div>
          <button
            className="matchday-link-button border border-white/14 bg-white/8 px-3 py-2 text-sm font-black text-white hover:bg-white/14"
            type="button"
            onClick={onClose}
          >
            Close
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {cartItems.length > 0 ? (
            <div className="space-y-3">
              {cartItems.map((item) => (
                <div
                  className="rounded-2xl border border-white/14 bg-white/8 p-3 text-sm"
                  key={item.product.id}
                >
                  <p className="font-black">
                    {item.product.name} x {item.quantity}
                  </p>
                  <p className="mt-1 text-white/68">
                    {formatMinorUnits(item.product.priceMinor * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border border-white/14 bg-white/8 p-3 text-sm text-white/72">
              Add a supporter pick to start building your matchday bag.
            </p>
          )}

          <div className="mt-4 rounded-[1.35rem] border border-white/14 bg-white/8 p-4">
            <p className="text-xs font-black uppercase tracking-[0.14em] text-[var(--matchday-highlight,#f3c848)]">
              {selectedContextLabel}
            </p>
            <p className="mt-2 text-lg font-black">
              Total {formatMinorUnits(cartTotalMinor)}
            </p>
            {activeCampaign ? (
              <p className="mt-2 text-sm text-white/68">
                Reward: {activeCampaign.discountPercent}% off{" "}
                {activeCampaign.featuredProduct} from{" "}
                {formatMinorUnits(activeCampaign.minimumBasketValueMinor)}.
              </p>
            ) : null}
          </div>

          <div
            className={`mt-4 rounded-[1.35rem] border p-4 text-sm font-semibold ${
              isEligible
                ? "border-[#f3c848]/30 bg-[#f3c848]/14 text-[#fff8ea]"
                : "border-white/16 bg-white/8 text-[#fff8ea]"
            }`}
          >
            {eligibilityMessage}
          </div>

          <div className="mt-5 space-y-3">
            <label className="flex flex-col gap-2 text-sm font-semibold">
              Name for pickup
              <input
                className="matchday-input"
                value={checkoutName}
                onChange={(event) => onCheckoutNameChange(event.target.value)}
              />
            </label>
            <label className="flex flex-col gap-2 text-sm font-semibold">
              Email receipt
              <input
                className="matchday-input"
                value={checkoutEmail}
                onChange={(event) => onCheckoutEmailChange(event.target.value)}
              />
            </label>
            <button
              className="matchday-button-primary w-full justify-center px-4 py-3 text-sm"
              disabled={cartItems.length === 0}
              type="button"
              onClick={onPlaceOrder}
            >
              Place order
            </button>
          </div>

          {orderName ? (
            <div className="mt-4 rounded-[1.35rem] border border-[#f3c848]/30 bg-[#f3c848]/14 p-4 text-sm text-white">
              <p className="font-black">Order reserved for {orderName}</p>
              <p className="mt-1 text-white/72">
                Your matchday order is ready to review. We have sent the receipt
                details to your email.
              </p>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
