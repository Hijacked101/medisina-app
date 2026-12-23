import React, { type FormEvent } from 'react';
import type { ChatMessage, ResetaOrder } from '../../store/medisinaStore';

interface ChatTabProps {
  activeOrder?: ResetaOrder;
  activeOrders?: ResetaOrder[];
  driverMessages: ChatMessage[];
  chatInput: string;
  onChatInputChange: (value: string) => void;
  onSendChat: (event: FormEvent) => void;
  onQuickReply?: (message: string) => void;
  onSelectOrder?: (orderId: string) => void;
  onOpenRun?: () => void;
}

const quickReplies = [
  { icon: 'near_me', label: 'I am nearby' },
  { icon: 'location_on', label: 'I am at the pickup point' },
  { icon: 'hourglass_top', label: 'Waiting for customer' },
] as const;

export const ChatTab: React.FC<ChatTabProps> = ({
  activeOrder,
  activeOrders = [],
  driverMessages,
  chatInput,
  onChatInputChange,
  onSendChat,
  onQuickReply,
  onSelectOrder,
  onOpenRun,
}) => (
  <div role="tabpanel" className="mt-gutter-lg flex flex-col gap-gutter-md">
    {!activeOrder ? (
      <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-gutter-lg text-center">
        <p className="font-body text-body-md text-on-surface-variant">Accept a delivery to open its customer chat.</p>
      </div>
    ) : (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
      {activeOrders.length > 1 && onSelectOrder && (
        <div className="flex gap-gutter-xs overflow-x-auto border-b border-outline-variant pb-gutter-sm">
          {activeOrders.map((order) => (
            <button
              key={order.id}
              type="button"
              onClick={() => onSelectOrder(order.id)}
              className={`min-h-[44px] shrink-0 rounded-md border px-gutter-md text-left ${
                order.id === activeOrder.id
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant bg-surface-container-low text-on-surface'
              }`}
            >
              <span className="block font-label text-label-sm">{order.orderNumber}</span>
              <span className="block max-w-40 truncate font-body text-label-sm">{order.patientName}</span>
            </button>
          ))}
        </div>
      )}
      <div className="flex items-start justify-between border-b border-outline-variant pb-gutter-sm gap-gutter-sm">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-gutter-xs">
            <div className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-container text-primary">
              <span className="material-symbols-outlined" aria-hidden="true">person</span>
            </div>
            <div className="min-w-0">
              <h3 className="font-headline text-title-md text-on-surface truncate">
                {activeOrder.patientName}
              </h3>
              <p className="font-body text-label-sm text-on-surface-variant truncate">
                Caregiver: {activeOrder.caregiverName}
              </p>
            </div>
          </div>
          <p className="mt-gutter-sm font-body text-label-sm text-on-surface-variant">
            Order {activeOrder.orderNumber} · {activeOrder.dropoffAddress}
          </p>
        </div>
        {onOpenRun && (
          <button
            type="button"
            onClick={onOpenRun}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-gutter-xs rounded-md border border-outline-variant bg-surface-container-low px-gutter-sm font-label text-label-sm text-primary"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">route</span>
            View run
          </button>
        )}
      </div>

        {onQuickReply && (
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant">Quick replies</span>
            <div className="flex flex-wrap gap-gutter-xs">
              {quickReplies.map((reply) => (
                <button key={reply.label} type="button" onClick={() => onQuickReply(reply.label)}
                  className="inline-flex min-h-[44px] items-center gap-gutter-xs rounded-full border border-outline-variant bg-surface-container-low px-gutter-md font-label text-label-sm text-primary transition-colors hover:bg-surface-container-high">
                  <span className="material-symbols-outlined text-body-md" aria-hidden="true">{reply.icon}</span>
                  {reply.label}
                </button>
              ))}
            </div>
          </div>
        )}
        <span className="font-mono text-mono-sm bg-success-container text-on-success-container px-gutter-sm py-gutter-xs rounded-DEFAULT whitespace-nowrap shrink-0">
          {activeOrder?.deliveryStep === 4 ? 'Delivered' : 'Active Run'}
        </span>

      <div className="flex flex-col gap-gutter-sm max-h-[260px] overflow-y-auto pr-gutter-xs">
        {driverMessages
          .filter((msg) => msg.orderId === activeOrder.id)
          .map((msg) => {
          const isSelf = msg.sender === 'driver';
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
    </div>
    )}
  </div>
);
