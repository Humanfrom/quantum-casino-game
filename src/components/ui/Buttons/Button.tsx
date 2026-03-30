import type { FC, ReactNode } from "react";

const typeOptions = {
  primary: "bg-white border-3 border-gray-950 text-gray-950",
  secondary: "bg-gray-950 text-white",
};

interface ButtonProps {
  children: ReactNode;
  type: "primary" | "secondary";
  className?: string;
}

const Button: FC<ButtonProps> = ({ children, type, className = "" }) => {
  return (
    <button
      className={`cursor-pointer pt-5 pb-7 px-8 text-lg shadow-[inset_0_-0.4rem_0_0_rgba(0,0,0)] rounded-2xl font-medium ${typeOptions[type]} ${className}`}
    >
      {children}
    </button>
  );
};

export default Button;
