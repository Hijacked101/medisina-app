import React, { type FormEvent } from 'react';
import type { ChatMessage, ResetaOrder } from '../../store/medisinaStore';

interface ChatTabProps {
  activeOrder?: ResetaOrder;
  driverMessages: ChatMessage[];
  chatInput: string;
  onChatInputChange: (value: string) => void;
  onSendChat: (event: FormEvent) => void;
  onSendQuickReply: (message: string) => void;
  onOpenRun: () => void;
}

export const ChatTab: React.FC<ChatTabProps> = ({
  activeOrder,
  driverMessages,
  chatInput,
  onChatInputChange,
  onSendChat,
  onSendQuickReply,
  onOpenRun,
}) => (
  <div role="tabpanel" className="mt-gutter-lg flex flex-col gap-gutter-md">
    {!activeOrder ? (
      <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg text-center">
        <p className="font-body text-body-md text-on-surface-variant">Accept a delivery to open its customer chat.</p>
      </div>
    ) : (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm gap-gutter-sm">
        <div className="min-w-0">
          <h3 className="font-headline text-title-md text-on-surface truncate">
            {activeOrder.caregiverName || activeOrder.patientName || 'Customer'}
          </h3>
          <p className="font-body text-label-sm text-on-surface-variant truncate">
            Order {activeOrder.orderNumber} · {activeOrder.dropoffAddress}
          </p>
        </div>
        <span className="font-mono text-mono-sm bg-success-container text-on-success-container px-gutter-sm py-gutter-xs rounded-DEFAULT whitespace-nowrap shrink-0">
          {activeOrder?.deliveryStep === 4 ? 'Delivered' : 'Active Run'}
        </span>
      </div>

      <div className="flex flex-col gap-gutter-sm max-h-[260px] overflow-y-auto pr-gutter-xs">
        {driverMessages.length === 0 && (
          <p className="font-body text-label-sm text-on-surface-variant">No messages yet.</p>
        )}
        {driverMessages.map((msg) => {
          const isSelf = msg.isSelf;
          return (
            <div
              key={msg.id}
              className={`rounded-md p-gutter-sm max-w-[85%] ${
                isSelf
                  ? 'bg-primary text-on-primary self-end'
                  : 'bg-surface-container-low text-on-surface self-start'
              }`}
            >
              <p className="font-body text-body-md">{msg.text}</p>
              <span
                className={`font-mono text-mono-sm ${
                  isSelf ? 'text-on-primary-container' : 'text-on-surface-variant'
                }`}
              >
                {msg.timestamp}
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col gap-gutter-xs" aria-label="Driver quick replies">
        <span className="font-label text-label-sm text-on-surface-variant">Quick replies</span>
        <div className="flex flex-wrap gap-gutter-xs">
          {[
            'I’m heading to the botica to pick up your order.',
            'I’ve picked up your order and am on my way.',
            'There’s a delay. I’ll send another update soon.',
          ].map((reply) => (
            <button
              key={reply}
              type="button"
              onClick={() => onSendQuickReply(reply)}
              className="min-h-[36px] rounded-full border border-outline-variant bg-surface-container-low px-gutter-sm font-label text-label-sm text-on-surface"
            >
              {reply}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={onSendChat}
        className="flex items-center gap-gutter-sm pt-gutter-sm border-t border-outline-variant"
      >
        <input
          type="text"
          value={chatInput}
          onChange={(event) => onChatInputChange(event.target.value)}
          placeholder="Update customer..."
          className="flex-1 min-h-[44px] px-gutter-md rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
        />
        <button
          type="submit"
          className="min-h-[44px] px-gutter-md rounded-md bg-primary text-on-primary font-label text-label-sm whitespace-nowrap shrink-0"
        >
          Send
        </button>
      </form>
      <button type="button" onClick={onOpenRun} className="min-h-[40px] self-start px-gutter-sm font-label text-label-sm text-primary hover:underline">
        Return to {activeOrder.orderNumber}
      </button>
    </div>
    )}
  </div>
);
