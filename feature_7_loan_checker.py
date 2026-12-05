"""
💰 ঋণ যোগ্যতা চেকার সিস্টেম
Loan Eligibility Checker Module
---------------------------------
কৃষকদের কৃষি ঋণের যোগ্যতা নির্ধারণ করুন
"""

import tkinter as tk
from tkinter import messagebox

class LoanEligibilityChecker:
    def __init__(self):
        self.rules = {
            "বয়স": {"min": 18, "max": 65},
            "ন্যূনতম জমি": {"min_decimal": 0.5},  # শতক/দশমিক
            "ন্যূনতম অভিজ্ঞতা": {"min": 1},  # বছর
            "সর্বোচ্চ ঋণ": {"max_per_acre": 50000}  # টাকা প্রতি একর
        }

    @staticmethod
    def calculate_emi(principal, annual_rate_pct=4.0, tenure_months=12):
        """Reducing-balance EMI হিসাব (বাংলাদেশ ব্যাংক ৪% বিশেষ বনাম ৮% সাধারণ কৃষি ঋণ)"""
        p = max(0.0, float(principal))
        n = max(1, int(tenure_months))
        r = (float(annual_rate_pct) / 100.0) / 12.0
        if p <= 0:
            return {"monthly_emi": 0.0, "total_interest": 0.0, "total_payable": 0.0}
        if r <= 0:
            emi = p / n
        else:
            factor = (1.0 + r) ** n
            emi = p * r * factor / (factor - 1.0)
        total_payable = emi * n
        return {
            "monthly_emi": round(emi, 2),
            "total_interest": round(total_payable - p, 2),
            "total_payable": round(total_payable, 2),
        }
    
    def check_eligibility(self, age, land_area_decimal, farming_experience, previous_loans=0, interest_rate=4.0, tenure_months=12):
        """ঋণ যোগ্যতা ও মাসিক কিস্তি (EMI) চেক করুন"""
        is_eligible = True
        reasons = []
        land_dec = max(0.0, float(land_area_decimal))
        prev_loan = max(0.0, float(previous_loans or 0))
        
        # বয়স চেক
        if age < self.rules["বয়স"]["min"] or age > self.rules["বয়স"]["max"]:
            is_eligible = False
            reasons.append(f"❌ বয়স সীমা বাইরে ({self.rules['বয়স']['min']}-{self.rules['বয়স']['max']} বছর)")
        else:
            reasons.append(f"✅ বয়স যোগ্য ({age} বছর)")
        
        # জমির পরিমাণ চেক (সঠিক একক: শতক/দশমিক; ১ একর = ১০০ শতক, ১ বিঘা = ৩৩ শতক)
        land_area_acres = land_dec / 100.0
        land_area_bigha = land_dec / 33.0
        if land_dec < self.rules["ন্যূনতম জমি"]["min_decimal"]:
            is_eligible = False
            reasons.append(f"❌ জমির পরিমাণ কম ({land_dec} শতক — ন্যূনতম {self.rules['ন্যূনতম জমি']['min_decimal']} শতক প্রয়োজন)")
        else:
            reasons.append(f"✅ জমির পরিমাণ যোগ্য ({land_dec:.1f} শতক / {land_area_bigha:.2f} বিঘা / {land_area_acres:.2f} একর)")
        
        # অভিজ্ঞতা চেক
        if farming_experience < self.rules["ন্যূনতম অভিজ্ঞতা"]["min"]:
            is_eligible = False
            reasons.append(f"❌ কৃষি অভিজ্ঞতা কম ({farming_experience} বছর — ন্যূনতম ১ বছর প্রয়োজন)")
        else:
            reasons.append(f"✅ অভিজ্ঞতা যোগ্য ({farming_experience} বছর)")
        
        # ঋণের পরিমাণ গণনা (পূর্ববর্তী বকেয়া ঋণ বাদে নিট প্রাপ্য সীমা)
        gross_max_loan = round(land_area_acres * self.rules["সর্বোচ্চ ঋণ"]["max_per_acre"], 2)
        net_max_loan = round(max(0.0, gross_max_loan - prev_loan), 2)
        if prev_loan > 0:
            if net_max_loan <= 0:
                is_eligible = False
                reasons.append(f"⚠️ পূর্ববর্তী বকেয়া ঋণ (৳{prev_loan:,.0f}) বর্তমান জমির সীমা অতিক্রম করেছে")
            else:
                reasons.append(f"ℹ️ পূর্ববর্তী ঋণ ৳{prev_loan:,.0f} সমন্বয় করে নিট প্রাপ্য ঋণ ৳{net_max_loan:,.0f}")

        effective_loan = net_max_loan if is_eligible else 0.0
        emi_4 = self.calculate_emi(effective_loan, 4.0, tenure_months)
        emi_8 = self.calculate_emi(effective_loan, 8.0, tenure_months)
        selected_emi = self.calculate_emi(effective_loan, interest_rate, tenure_months)
        
        return {
            "is_eligible": is_eligible,
            "reasons": reasons,
            "gross_max_loan": gross_max_loan,
            "max_loan": net_max_loan,
            "previous_loans": prev_loan,
            "land_bigha": round(land_area_bigha, 2),
            "land_acres": round(land_area_acres, 2),
            "interest_rate": float(interest_rate),
            "tenure_months": int(tenure_months),
            "emi_selected": selected_emi,
            "emi_4pct": emi_4,
            "emi_8pct": emi_8,
        }


def open_loan_eligibility_window(root):
    """ঋণ যোগ্যতা চেকার উইন্ডো খুলুন"""
    loan_win = tk.Toplevel(root)
    loan_win.title("💰 ঋণ যোগ্যতা চেকার")
    loan_win.geometry("700x750")
    loan_win.config(bg="#fff8e1")

    header = tk.Frame(loan_win, bg="#f9a825")
    header.pack(fill="x")
    tk.Label(header, text="💰 ঋণ যোগ্যতা চেকার", bg="#f9a825", fg="white",
             font=("Arial", 13, "bold"), pady=10).pack()
    
    checker = LoanEligibilityChecker()
    
    # ======= শিরোনাম =======
    title_frame = tk.Frame(loan_win, bg="#fbc02d")
    title_frame.pack(fill="x")
    tk.Label(title_frame, text="💰 কৃষি ঋণ যোগ্যতা পরীক্ষা", 
            font=("Arial", 14, "bold"), bg="#fbc02d", fg="white", pady=10).pack()
    
    # ======= ইনপুট ফ্রেম =======
    input_frame = tk.LabelFrame(loan_win, text="📝 আপনার তথ্য প্রদান করুন", 
                                bg="#fff8e1", font=("Arial", 11, "bold"), padx=20, pady=15)
    input_frame.pack(fill="x", padx=10, pady=10)
    
    # বয়স
    tk.Label(input_frame, text="বয়স (বছর):", bg="#fff8e1", font=("Arial", 10)).grid(row=0, column=0, sticky="w", pady=8)
    age_entry = tk.Entry(input_frame, width=20)
    age_entry.grid(row=0, column=1, padx=10, pady=8)
    tk.Label(input_frame, text="(১৮-৬৫ বছর)", bg="#fff8e1", font=("Arial", 9), fg="gray").grid(row=0, column=2, sticky="w")
    
    # জমির পরিমাণ
    tk.Label(input_frame, text="জমির পরিমাণ (দশমিক):", bg="#fff8e1", font=("Arial", 10)).grid(row=1, column=0, sticky="w", pady=8)
    land_entry = tk.Entry(input_frame, width=20)
    land_entry.grid(row=1, column=1, padx=10, pady=8)
    tk.Label(input_frame, text="(কমপক্ষে ০.৫ দশমিক)", bg="#fff8e1", font=("Arial", 9), fg="gray").grid(row=1, column=2, sticky="w")
    
    # কৃষি অভিজ্ঞতা
    tk.Label(input_frame, text="কৃষি অভিজ্ঞতা (বছর):", bg="#fff8e1", font=("Arial", 10)).grid(row=2, column=0, sticky="w", pady=8)
    exp_entry = tk.Entry(input_frame, width=20)
    exp_entry.grid(row=2, column=1, padx=10, pady=8)
    tk.Label(input_frame, text="(১ বছরের বেশি)", bg="#fff8e1", font=("Arial", 9), fg="gray").grid(row=2, column=2, sticky="w")
    
    # পূর্ববর্তী ঋণ
    tk.Label(input_frame, text="পূর্ববর্তী ঋণ (টাকা):", bg="#fff8e1", font=("Arial", 10)).grid(row=3, column=0, sticky="w", pady=8)
    prev_loan_entry = tk.Entry(input_frame, width=20)
    prev_loan_entry.grid(row=3, column=1, padx=10, pady=8)
    tk.Label(input_frame, text="(যদি থাকে তো)", bg="#fff8e1", font=("Arial", 9), fg="gray").grid(row=3, column=2, sticky="w")
    
    # ======= ফলাফল ফ্রেম =======
    result_frame = tk.LabelFrame(loan_win, text="📊 যোগ্যতা পরীক্ষার ফলাফল", 
                                 bg="#fff8e1", font=("Arial", 11, "bold"))
    result_frame.pack(fill="both", expand=True, padx=10, pady=10)
    
    result_text = tk.Text(result_frame, bg="white", font=("Courier", 10), height=18)
    result_text.pack(fill="both", expand=True, padx=5, pady=5)
    result_text.config(state="disabled")
    
    def check():
        """যোগ্যতা পরীক্ষা করুন"""
        try:
            age = int(age_entry.get())
            land = float(land_entry.get())
            exp = int(exp_entry.get())
            prev_loan = float(prev_loan_entry.get() or 0)
            
            result = checker.check_eligibility(age, land, exp, prev_loan)
            
            result_text.config(state="normal")
            result_text.delete(1.0, tk.END)
            
            if result['is_eligible']:
                status = "✅ আপনি ঋণের জন্য যোগ্য"
                status_color = "সবুজ"
            else:
                status = "❌ আপনি এখনো ঋণের যোগ্য নন"
                status_color = "লাল"
            
            output = f"""
╔════════════════════════════════════════════╗
║         ঋণ যোগ্যতা চেক রিপোর্ট          ║
╚════════════════════════════════════════════╝

📊 আপনার তথ্য:
{'─'*44}
  • বয়স: {age} বছর
  • জমি: {land} দশমিক
  • অভিজ্ঞতা: {exp} বছর
  • পূর্ব ঋণ: ৳{prev_loan:,}

✨ যোগ্যতা পরীক্ষা:
{'─'*44}
"""
            
            for reason in result['reasons']:
                output += f"\n{reason}"
            
            output += f"""

╔════════════════════════════════════════════╗
║              চূড়ান্ত ফলাফল              ║
╠════════════════════════════════════════════╣
║ {status:<42} ║
"""
            
            if result['is_eligible']:
                output += f"""╠════════════════════════════════════════════╣
║ 💰 সর্বোচ্চ ঋণ সীমা: ৳{result['max_loan']:,} ║
"""
            
            output += """╚════════════════════════════════════════════╝

📞 যোগাযোগ করুন:
  • কৃষি অফিস - আপনার এলাকা
  • ব্যাংক শাখা (কৃষি বিভাগ)
  • জেলা কৃষক উন্নয়ন কর্মসূচি
"""
            
            result_text.insert(1.0, output)
            result_text.config(state="disabled")
            
        except ValueError:
            messagebox.showerror("ত্রুটি", "❌ সঠিক সংখ্যা দিন")
    
    def clear():
        """ক্লিয়ার করুন"""
        age_entry.delete(0, tk.END)
        land_entry.delete(0, tk.END)
        exp_entry.delete(0, tk.END)
        prev_loan_entry.delete(0, tk.END)
        result_text.config(state="normal")
        result_text.delete(1.0, tk.END)
        result_text.config(state="disabled")
    
    # ======= বোতাম ফ্রেম =======
    button_frame = tk.Frame(loan_win, bg="#fff8e1")
    button_frame.pack(fill="x", padx=10, pady=10)
    
    tk.Button(button_frame, text="✅ পরীক্ষা করুন", command=check,
              bg="#fbc02d", fg="black", font=("Arial", 11, "bold"), padx=20, pady=8,
              relief="flat", bd=0, activebackground="#ffeb3b").pack(side="left", padx=5)
    
    tk.Button(button_frame, text="🔄 পরিষ্কার করুন", command=clear,
              bg="#1976d2", fg="white", font=("Arial", 10, "bold"), padx=15, pady=8,
              relief="flat", bd=0, activebackground="#42a5f5").pack(side="left", padx=5)
    
    tk.Button(button_frame, text="❌ বন্ধ করুন", command=loan_win.destroy,
              bg="#d32f2f", fg="white", font=("Arial", 10, "bold"), padx=15, pady=8,
              relief="flat", bd=0, activebackground="#e57373").pack(side="left", padx=5)


if __name__ == "__main__":
    root = tk.Tk()
    root.title("Loan Eligibility Test")
    root.geometry("400x200")
    tk.Button(root, text="Open Checker", command=lambda: open_loan_eligibility_window(root)).pack(pady=20)
    root.mainloop()
