"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useAuthUser } from "@/hooks/use-auth-user";
import { SignupForm } from "@/components/forms/signup-form";

interface MarketingAuthButtonProps {
  targetHref: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Routes signed-in users straight to the requested feature route, or opens
 * the Loomingo sign-in modal for new visitors and redirects upon completion.
 */
export default function MarketingAuthButton({
  targetHref,
  className,
  children,
}: MarketingAuthButtonProps) {
  const [isSignInOpen, setIsSignInOpen] = useState(false);
  const router = useRouter();
  const { user } = useAuthUser();

  const handleClick = () => {
    if (user) {
      router.push(targetHref);
    } else {
      setIsSignInOpen(true);
    }
  };

  return (
    <>
      <button type="button" onClick={handleClick} className={className}>
        {children}
      </button>

      <DialogPrimitive.Root open={isSignInOpen} onOpenChange={setIsSignInOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[100] bg-zinc-900/40 backdrop-blur-md animate-in fade-in duration-700" />
          <DialogPrimitive.Content className="fixed left-[50%] top-[50%] z-[100] translate-x-[-50%] translate-y-[-50%] p-0 border-none rounded-[32px] outline-none w-full max-w-sm animate-in fade-in slide-in-from-bottom-24 zoom-in-[0.95] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]">
            <DialogPrimitive.Title className="sr-only">
              Sign In to Loomingo
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">
              Sign in to continue to Loomingo.
            </DialogPrimitive.Description>

            <DialogPrimitive.Close className="absolute right-4 top-4 z-50 rounded-full p-2 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 transition-colors focus:outline-none cursor-pointer">
              <X size={18} />
              <span className="sr-only">Close</span>
            </DialogPrimitive.Close>

            <SignupForm redirectTo={targetHref} />
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}
