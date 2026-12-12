export function greetingTitle(name: string, date = new Date()) {
  const hour = date.getHours();
  const greet =
    hour < 12 ? "Good Morning" : hour < 18 ? "Good Afternoon" : "Good Evening";
  return `${greet}, ${name}`;
}

export function firstName(name?: string | null, email?: string | null) {
  const fromName = name?.trim().split(/\s+/)[0];
  if (fromName) return fromName;
  const local = email?.split("@")[0]?.trim();
  return local || "there";
}
