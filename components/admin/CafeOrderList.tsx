"use client";

import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveCafeOrder } from "@/app/admin/(protected)/cafes/order/actions";
import { Button } from "@/components/ui/Button";
import { reorder } from "@/lib/images";

export type OrderItem = { id: string; name: string; city: string; coverUrl: string };

function Row({ item, index, count, onMove }: { item: OrderItem; index: number; count: number; onMove: (to: number) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const small = "h-8 w-8 rounded-full border border-neutral-300 bg-white text-body-small text-neutral-800 disabled:opacity-40";
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`flex items-center gap-3 rounded-2xl bg-neutral-50 p-3 ${isDragging ? "z-10 opacity-70" : ""}`}>
      <span className="w-6 text-center text-h2 text-neutral-600">{index + 1}</span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.coverUrl} alt="" className="h-16 w-9 rounded-lg object-cover" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-h2 text-neutral-800">{item.name}</span>
        <span className="block truncate text-body-small text-neutral-600">{item.city}</span>
      </span>
      <button type="button" className={small} disabled={index === 0} aria-label={`Move ${item.name} up`} onClick={() => onMove(index - 1)}>↑</button>
      <button type="button" className={small} disabled={index === count - 1} aria-label={`Move ${item.name} down`} onClick={() => onMove(index + 1)}>↓</button>
      <button type="button" className="h-8 cursor-grab rounded-full bg-white px-3 text-body-small text-neutral-800 active:cursor-grabbing" aria-label={`Drag ${item.name}`} {...attributes} {...listeners}>Drag</button>
    </li>
  );
}

export function CafeOrderList({ items: initial }: { items: OrderItem[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  const move = (from: number, to: number) => {
    setItems((p) => reorder(p, from, to));
    setDirty(true);
    setState("idle");
  };
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    move(items.findIndex((i) => i.id === active.id), items.findIndex((i) => i.id === over.id));
  };
  async function save() {
    setState("saving");
    try {
      await saveCafeOrder(items.map((i) => i.id));
      setDirty(false);
      setState("saved");
      router.refresh();
    } catch {
      setState("failed");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
          <ol className="flex flex-col gap-2">
            {items.map((item, i) => <Row key={item.id} item={item} index={i} count={items.length} onMove={(to) => move(i, to)} />)}
          </ol>
        </SortableContext>
      </DndContext>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="primary" disabled={!dirty || state === "saving"} onClick={save}>{state === "saving" ? "Saving…" : "Save order"}</Button>
        {state === "saved" ? <span role="status" className="text-body text-green-500">Saved. The site now shows this order.</span> : null}
        {state === "failed" ? <span role="alert" className="text-body text-[#B3261E]">Could not save. Run the 0003 setup in Supabase if you have not, then try again.</span> : null}
      </div>
    </div>
  );
}
