function formatCountdown(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const paddedMinutes = String(minutes).padStart(2, "0");
  const paddedSeconds = String(seconds).padStart(2, "0");

  return hours > 0
    ? `${hours}:${paddedMinutes}:${paddedSeconds}`
    : `${minutes}:${paddedSeconds}`;
}

function updateCountdown(countdown: HTMLElement): boolean {
  const expiresAt = Number(new Date(countdown.dataset.paymentExpiresAt ?? ""));
  const paymentBox = countdown.closest<HTMLElement>("[data-payment-box]");

  if (!Number.isFinite(expiresAt)) {
    countdown.textContent = "";
    return false;
  }

  const remainingMilliseconds = expiresAt - Date.now();
  const isExpired = remainingMilliseconds <= 0;
  const qrImage = paymentBox?.querySelector<HTMLElement>("[data-payment-qr]");
  const expiredMessage = paymentBox?.querySelector<HTMLElement>(
    "[data-payment-expired-message]",
  );

  countdown.textContent = isExpired
    ? "Đã hết hạn"
    : formatCountdown(remainingMilliseconds);
  countdown.classList.toggle("text-red-700", isExpired);
  countdown.classList.toggle("text-emerald-700", !isExpired);
  qrImage?.classList.toggle("hidden", isExpired);
  expiredMessage?.classList.toggle("hidden", !isExpired);

  return !isExpired;
}

export function bindPaymentCountdowns(root: ParentNode = document): () => void {
  const countdowns = Array.from(
    root.querySelectorAll<HTMLElement>("[data-payment-countdown]"),
  );

  if (countdowns.length === 0) {
    return () => {};
  }

  const updateAll = () => {
    const hasActiveCountdown = countdowns
      .map(updateCountdown)
      .some((isActive) => isActive);

    if (!hasActiveCountdown) {
      window.clearInterval(intervalId);
    }
  };
  const intervalId = window.setInterval(updateAll, 1000);

  updateAll();

  return () => window.clearInterval(intervalId);
}
