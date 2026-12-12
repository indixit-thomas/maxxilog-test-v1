export function Toggle({ on }: { on: boolean }) {
  return (
    <span className={`relative inline-block h-[14px] w-[34px] rounded-full ${on ? "bg-[#8fd19e]" : "bg-gray-300"}`}>
      <span className={`absolute top-1/2 h-[20px] w-[20px] -translate-y-1/2 rounded-full shadow ${on ? "right-0 bg-[#3cb54a]" : "left-0 bg-white"}`} />
    </span>
  );
}
