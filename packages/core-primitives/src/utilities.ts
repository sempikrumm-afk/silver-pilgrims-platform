export interface CarriedItem {
  id: string;
  quantity: number;
  weightEach: number;
  stowed?: boolean;
}

export function totalCarriedWeight(items: readonly CarriedItem[]): number {
  return items.reduce((sum, item) => {
    if (item.stowed) return sum;
    return sum + Math.max(0, item.quantity) * Math.max(0, item.weightEach);
  }, 0);
}

export interface AuditRecord<TState> {
  actorId: string;
  action: string;
  before: TState;
  after: TState;
  reason?: string;
  at: string;
}

export interface TurnOrderParticipant {
  id: string;
  initiative: number;
  active: boolean;
}

export function sortTurnOrder(participants: readonly TurnOrderParticipant[]): TurnOrderParticipant[] {
  return participants
    .filter((p) => p.active)
    .slice()
    .sort((a, b) => b.initiative - a.initiative || a.id.localeCompare(b.id));
}
