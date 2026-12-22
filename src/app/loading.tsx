import { TacyntSpinner } from "@/components/ui/TacyntLoader";

export default function Loading() {
  return (
    <div className="flex flex-1 items-center justify-center py-40">
      <TacyntSpinner size={48} />
    </div>
  );
}
