// All amounts in integer paise. Paid is the net amount after reversals.
export function balance(
  charges: number,
  paid: number,
  discount = 0,
): { due: number; status: "Paid" | "Partial" | "Unpaid" } {
  if (
    ![charges, paid, discount].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    ) ||
    paid > charges - discount
  )
    throw new RangeError("Invalid fee amounts");
  const due = charges - discount - paid;
  return { due, status: due === 0 ? "Paid" : paid ? "Partial" : "Unpaid" };
}
