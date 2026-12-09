"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  User, Mail, Phone, Lock, MapPin, Users, Heart, FileText, CheckCircle2,
  ChevronLeft, ChevronRight, Send, Plus, Trash2, ShieldCheck, Info, Wand2
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useStore, getNextMembershipNumber } from "@/lib/store";
import { useToast } from "@/components/ui/Toast";
import { generateId } from "@/lib/utils";
import type { Member, User as UserType, FamilyMember } from "@/lib/types";

interface FormData {
  fullName: string; email: string; phone: string;
  country: string; state: string; city: string;
  password: string; confirmPassword: string;
  nokName: string; nokRelationship: string; nokContact: string;
  spouse: string; father: string; mother: string;
  children: { id: string; name: string }[];
  brothers: { id: string; name: string }[];
  sisters: { id: string; name: string }[];
  acceptPrivacy: boolean; acceptTerms: boolean;
}

const STEPS = [
  { title: "Personal Information", desc: "Tell us about yourself" },
  { title: "Next of Kin", desc: "Who should receive support on your behalf" },
  { title: "Family Information", desc: "Covered family members" },
  { title: "Membership Policy", desc: "Review membership terms" },
  { title: "Review & Submit", desc: "Confirm your application" },
];

export default function RegisterPage() {
  const router = useRouter();
  const { data, dispatch } = useStore();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<FormData>({
    fullName: "", email: "", phone: "",
    country: "USA", state: "", city: "",
    password: "", confirmPassword: "",
    nokName: "", nokRelationship: "", nokContact: "",
    spouse: "", father: "", mother: "",
    children: [], brothers: [], sisters: [],
    acceptPrivacy: false, acceptTerms: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const setField = (field: keyof FormData, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const fillDemoData = () => {
    setForm({
      fullName: "Mariam Juma",
      email: "mariam.juma@example.com",
      phone: "+1 202-555-3000",
      country: "USA",
      state: "Maryland",
      city: "Silver Spring",
      password: "Demo1234!",
      confirmPassword: "Demo1234!",
      nokName: "Hassan Juma",
      nokRelationship: "Spouse",
      nokContact: "+1 202-555-3001",
      spouse: "Hassan Juma",
      father: "Juma Sr.",
      mother: "Asha Juma",
      children: [{ id: "1", name: "Lisa Juma" }],
      brothers: [{ id: "1", name: "David Juma" }],
      sisters: [],
      acceptPrivacy: true,
      acceptTerms: true,
    });
    toast.info("Demo data filled", "Review the form and submit when ready.");
  };

  const validateStep = (s: number): boolean => {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (!form.fullName.trim()) e.fullName = "Full name is required";
      if (!form.email.trim()) e.email = "Email is required";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Please enter a valid email";
      else if (data.users.some((u) => u.email.toLowerCase() === form.email.toLowerCase())) e.email = "An account with this email already exists";
      if (!form.phone.trim()) e.phone = "Phone is required";
      if (!form.state.trim()) e.state = "State is required";
      if (!form.city.trim()) e.city = "City is required";
      if (!form.password) e.password = "Password is required";
      else if (form.password.length < 8) e.password = "Password must be at least 8 characters";
      if (form.password !== form.confirmPassword) e.confirmPassword = "Passwords do not match";
    } else if (s === 1) {
      if (!form.nokName.trim()) e.nokName = "Next of kin name is required";
      if (!form.nokRelationship.trim()) e.nokRelationship = "Relationship is required";
      if (!form.nokContact.trim()) e.nokContact = "Contact number is required";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(s + 1, STEPS.length - 1));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };
  const back = () => {
    setStep((s) => Math.max(s - 1, 0));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = () => {
    if (!form.acceptPrivacy || !form.acceptTerms) {
      toast.error("Please accept the Privacy Policy and Terms & Conditions");
      return;
    }
    setSubmitting(true);
    setTimeout(() => {
      const memberId = generateId("m");
      const userId = generateId("u");
      const joiningFeeId = generateId("jf");
      const now = new Date().toISOString();

      const family: FamilyMember[] = [];
      if (form.spouse.trim()) family.push({ id: generateId("f"), name: form.spouse, relationship: "spouse" });
      if (form.father.trim()) family.push({ id: generateId("f"), name: form.father, relationship: "father" });
      if (form.mother.trim()) family.push({ id: generateId("f"), name: form.mother, relationship: "mother" });
      form.children.forEach((c) => c.name.trim() && family.push({ id: generateId("f"), name: c.name, relationship: "child" }));
      form.brothers.forEach((b) => b.name.trim() && family.push({ id: generateId("f"), name: b.name, relationship: "brother" }));
      form.sisters.forEach((s) => s.name.trim() && family.push({ id: generateId("f"), name: s.name, relationship: "sister" }));

      const newUser: UserType = {
        id: userId,
        email: form.email,
        password: form.password,
        role: "member",
        memberId,
        name: form.fullName,
        createdAt: now,
      };

      const newMember: Member = {
        id: memberId,
        userId,
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        country: form.country,
        state: form.state,
        city: form.city,
        membershipNumber: null,
        status: "pending_approval",
        nextOfKin: { name: form.nokName, relationship: form.nokRelationship, contactNumber: form.nokContact },
        family,
        joiningFeeId,
        probationStartDate: null,
        probationEndDate: null,
        appliedAt: now,
        approvedAt: null,
        removedAt: null,
        removalReason: null,
        reapplicationEligibleAt: null,
        rejectedAt: null,
        rejectionReason: null,
        adminNotes: "",
      };

      dispatch({ type: "ADD_MEMBER", member: newMember, user: newUser });
      dispatch({
        type: "ADD_NOTIFICATION",
        notification: {
          id: generateId("n"),
          userId,
          type: "application_submitted",
          title: "Application Received",
          message: "Your membership application has been received and is under review.",
          read: false,
          createdAt: now,
          link: "/member/dashboard",
        },
      });
      // Notify admins
      data.users.filter((u) => u.role === "admin").forEach((admin) => {
        dispatch({
          type: "ADD_NOTIFICATION",
          notification: {
            id: generateId("n"),
            userId: admin.id,
            type: "application_submitted",
            title: "New Application",
            message: `A new membership application from ${form.fullName} is awaiting review.`,
            read: false,
            createdAt: now,
            link: `/admin/applications/${memberId}`,
          },
        });
      });

      toast.success("Application submitted", "Redirecting to your dashboard...");
      // Auto-login the new user
      setTimeout(() => {
        // Use login via store — set session directly
        localStorage.setItem("snn_session_v1", JSON.stringify({ userId, role: "member" }));
        router.push("/registration-success");
      }, 800);
    }, 800);
  };

  return (
    <div className="min-h-screen bg-ivory">
      {/* Header */}
      <header className="bg-white border-b border-sage/70">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Image src="/logo.svg" alt="SNN logo" width={36} height={36} />
            <span className="font-bold text-brand">Sisi Ni Ndugu</span>
          </Link>
          <Link href="/login" className="text-sm text-brand hover:underline">Already a member? Sign in</Link>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-brand">Become a Member</h1>
          <p className="mt-2 text-ink/60">Join the Sisi Ni Ndugu community — together, we are family.</p>
        </div>

        {/* Progress */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {STEPS.map((s, i) => (
              <React.Fragment key={i}>
                <div className="flex flex-col items-center flex-shrink-0">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                      i < step ? "bg-success text-white" :
                      i === step ? "bg-brand text-white" :
                      "bg-sage text-ink/50"
                    }`}
                  >
                    {i < step ? <CheckCircle2 className="h-5 w-5" /> : i + 1}
                  </div>
                  <p className={`text-[10px] mt-1 text-center hidden sm:block max-w-[80px] ${i === step ? "text-brand font-medium" : "text-ink/50"}`}>
                    {s.title}
                  </p>
                </div>
                {i < STEPS.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-1 ${i < step ? "bg-success" : "bg-sage"}`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        <Card>
          <CardContent className="p-6 md:p-8">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h2 className="text-lg font-semibold text-brand">{STEPS[step].title}</h2>
                <p className="text-sm text-ink/60">{STEPS[step].desc}</p>
              </div>
              {step === 0 && (
                <Button variant="ghost" size="sm" onClick={fillDemoData} leftIcon={<Wand2 className="h-4 w-4" />}>
                  Fill Demo Data
                </Button>
              )}
            </div>

            {/* Step 0 — Personal Info */}
            {step === 0 && (
              <div className="space-y-4 mt-6">
                <Input label="Full Name" required value={form.fullName} onChange={(e) => setField("fullName", e.target.value)} error={errors.fullName} leftIcon={<User className="h-4 w-4" />} />
                <div className="grid sm:grid-cols-2 gap-4">
                  <Input label="Email" type="email" required value={form.email} onChange={(e) => setField("email", e.target.value)} error={errors.email} leftIcon={<Mail className="h-4 w-4" />} />
                  <Input label="Phone" required value={form.phone} onChange={(e) => setField("phone", e.target.value)} error={errors.phone} leftIcon={<Phone className="h-4 w-4" />} />
                </div>
                <div className="grid sm:grid-cols-3 gap-4">
                  <Select label="Country" required value={form.country} onChange={(e) => setField("country", e.target.value)}>
                    <option value="USA">USA</option>
                  </Select>
                  <Input label="State" required value={form.state} onChange={(e) => setField("state", e.target.value)} error={errors.state} placeholder="Maryland" />
                  <Input label="City" required value={form.city} onChange={(e) => setField("city", e.target.value)} error={errors.city} placeholder="Silver Spring" />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Input label="Password" type="password" required value={form.password} onChange={(e) => setField("password", e.target.value)} error={errors.password} leftIcon={<Lock className="h-4 w-4" />} hint="Minimum 8 characters" />
                  <Input label="Confirm Password" type="password" required value={form.confirmPassword} onChange={(e) => setField("confirmPassword", e.target.value)} error={errors.confirmPassword} leftIcon={<Lock className="h-4 w-4" />} />
                </div>
                <div className="bg-info-soft border border-info/20 rounded-md p-3 flex items-start gap-2">
                  <Info className="h-4 w-4 text-info flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-info">SNN serves the Tanzanian community in Washington DC, Maryland, and Virginia. Specific geographic eligibility is being finalized.</p>
                </div>
              </div>
            )}

            {/* Step 1 — Next of Kin */}
            {step === 1 && (
              <div className="space-y-4 mt-6">
                <div className="bg-sage/40 rounded-md p-3 flex items-start gap-2 mb-2">
                  <Heart className="h-4 w-4 text-gold flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-ink/70">Your next of kin will receive bereavement funds on your behalf in the event of your passing. Please provide accurate contact information.</p>
                </div>
                <Input label="Next of Kin Full Name" required value={form.nokName} onChange={(e) => setField("nokName", e.target.value)} error={errors.nokName} />
                <div className="grid sm:grid-cols-2 gap-4">
                  <Select label="Relationship" required value={form.nokRelationship} onChange={(e) => setField("nokRelationship", e.target.value)} error={errors.nokRelationship}>
                    <option value="">Select relationship...</option>
                    <option value="Spouse">Spouse</option>
                    <option value="Child">Child</option>
                    <option value="Brother">Brother</option>
                    <option value="Sister">Sister</option>
                    <option value="Mother">Mother</option>
                    <option value="Father">Father</option>
                    <option value="Other">Other</option>
                  </Select>
                  <Input label="Contact Number" required value={form.nokContact} onChange={(e) => setField("nokContact", e.target.value)} error={errors.nokContact} leftIcon={<Phone className="h-4 w-4" />} />
                </div>
              </div>
            )}

            {/* Step 2 — Family Info */}
            {step === 2 && (
              <div className="space-y-5 mt-6">
                <p className="text-sm text-ink/60">List your covered family members. Only include family members you have. You can add multiple children, brothers, and sisters.</p>
                <Input label="Spouse's Name" value={form.spouse} onChange={(e) => setField("spouse", e.target.value)} placeholder="If applicable" />
                <div className="grid sm:grid-cols-2 gap-4">
                  <Input label="Father's Name" value={form.father} onChange={(e) => setField("father", e.target.value)} placeholder="If applicable" />
                  <Input label="Mother's Name" value={form.mother} onChange={(e) => setField("mother", e.target.value)} placeholder="If applicable" />
                </div>
                {[
                  { label: "Children", items: form.children, setItems: (v: any) => setField("children", v) },
                  { label: "Brothers", items: form.brothers, setItems: (v: any) => setField("brothers", v) },
                  { label: "Sisters", items: form.sisters, setItems: (v: any) => setField("sisters", v) },
                ].map((group, gi) => (
                  <div key={gi}>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-sm font-medium text-ink">{group.label}</label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        leftIcon={<Plus className="h-3.5 w-3.5" />}
                        onClick={() => group.setItems([...group.items, { id: generateId("c"), name: "" }])}
                      >
                        Add
                      </Button>
                    </div>
                    <div className="space-y-2">
                      {group.items.length === 0 && <p className="text-xs text-ink/40 italic">No {group.label.toLowerCase()} added</p>}
                      {group.items.map((item: any, idx: number) => (
                        <div key={item.id} className="flex gap-2">
                          <Input
                            value={item.name}
                            onChange={(e) => {
                              const updated = [...group.items];
                              updated[idx] = { ...item, name: e.target.value };
                              group.setItems(updated);
                            }}
                            placeholder={`${group.label.slice(0, -1)} name`}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => group.setItems(group.items.filter((_: any, i: number) => i !== idx))}
                            className="text-error hover:bg-error-soft"
                            aria-label="Remove"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Step 3 — Membership Policy */}
            {step === 3 && (
              <div className="space-y-4 mt-6">
                <div className="bg-sage/40 rounded-md p-4 space-y-3">
                  <h3 className="font-semibold text-brand text-sm">Membership Terms</h3>
                  <ul className="space-y-2 text-sm text-ink/70">
                    <li className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-success flex-shrink-0 mt-0.5" /><span>One-time <strong>$20 joining fee</strong> — no recurring subscription</span></li>
                    <li className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-success flex-shrink-0 mt-0.5" /><span><strong>90-day probationary period</strong> after approval</span></li>
                    <li className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-success flex-shrink-0 mt-0.5" /><span><strong>Mandatory campaign contributions</strong> when losses occur</span></li>
                    <li className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-success flex-shrink-0 mt-0.5" /><span><strong>7-day contribution deadline</strong> per campaign</span></li>
                    <li className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-success flex-shrink-0 mt-0.5" /><span>Missing contributions may result in <strong>membership removal</strong></span></li>
                    <li className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-success flex-shrink-0 mt-0.5" /><span>Removed members must wait <strong>90 days</strong> before reapplying</span></li>
                    <li className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-success flex-shrink-0 mt-0.5" /><span>Membership number assigned only after <strong>administrative approval</strong></span></li>
                  </ul>
                </div>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="checkbox" checked={form.acceptPrivacy} onChange={(e) => setField("acceptPrivacy", e.target.checked)} className="mt-1 rounded border-sage" />
                  <span className="text-sm text-ink/70">I have read and agree to the <Link href="/privacy-policy" target="_blank" className="text-brand hover:underline">Privacy Policy</Link>.</span>
                </label>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="checkbox" checked={form.acceptTerms} onChange={(e) => setField("acceptTerms", e.target.checked)} className="mt-1 rounded border-sage" />
                  <span className="text-sm text-ink/70">I have read and agree to the <Link href="/terms-and-conditions" target="_blank" className="text-brand hover:underline">Terms &amp; Conditions</Link>.</span>
                </label>
              </div>
            )}

            {/* Step 4 — Review */}
            {step === 4 && (
              <div className="space-y-5 mt-6">
                <div className="bg-sage/40 rounded-md p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-brand text-sm">Personal Information</h3>
                    <button onClick={() => setStep(0)} className="text-xs text-brand hover:underline">Edit</button>
                  </div>
                  <dl className="grid sm:grid-cols-2 gap-2 text-sm">
                    <div><dt className="text-ink/50 text-xs">Name</dt><dd className="text-ink">{form.fullName}</dd></div>
                    <div><dt className="text-ink/50 text-xs">Email</dt><dd className="text-ink break-all">{form.email}</dd></div>
                    <div><dt className="text-ink/50 text-xs">Phone</dt><dd className="text-ink">{form.phone}</dd></div>
                    <div><dt className="text-ink/50 text-xs">Location</dt><dd className="text-ink">{form.city}, {form.state}, {form.country}</dd></div>
                  </dl>
                </div>
                <div className="bg-sage/40 rounded-md p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-brand text-sm">Next of Kin</h3>
                    <button onClick={() => setStep(1)} className="text-xs text-brand hover:underline">Edit</button>
                  </div>
                  <dl className="grid sm:grid-cols-2 gap-2 text-sm">
                    <div><dt className="text-ink/50 text-xs">Name</dt><dd className="text-ink">{form.nokName}</dd></div>
                    <div><dt className="text-ink/50 text-xs">Relationship</dt><dd className="text-ink">{form.nokRelationship}</dd></div>
                    <div><dt className="text-ink/50 text-xs">Contact</dt><dd className="text-ink">{form.nokContact}</dd></div>
                  </dl>
                </div>
                <div className="bg-sage/40 rounded-md p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-brand text-sm">Family Information</h3>
                    <button onClick={() => setStep(2)} className="text-xs text-brand hover:underline">Edit</button>
                  </div>
                  <dl className="grid sm:grid-cols-2 gap-2 text-sm">
                    <div><dt className="text-ink/50 text-xs">Spouse</dt><dd className="text-ink">{form.spouse || "—"}</dd></div>
                    <div><dt className="text-ink/50 text-xs">Father</dt><dd className="text-ink">{form.father || "—"}</dd></div>
                    <div><dt className="text-ink/50 text-xs">Mother</dt><dd className="text-ink">{form.mother || "—"}</dd></div>
                    <div><dt className="text-ink/50 text-xs">Children</dt><dd className="text-ink">{form.children.map((c) => c.name).filter(Boolean).join(", ") || "—"}</dd></div>
                    <div><dt className="text-ink/50 text-xs">Brothers</dt><dd className="text-ink">{form.brothers.map((b) => b.name).filter(Boolean).join(", ") || "—"}</dd></div>
                    <div><dt className="text-ink/50 text-xs">Sisters</dt><dd className="text-ink">{form.sisters.map((s) => s.name).filter(Boolean).join(", ") || "—"}</dd></div>
                  </dl>
                </div>
                <div className="bg-brand/5 border border-brand/20 rounded-md p-4 flex items-start gap-2">
                  <ShieldCheck className="h-4 w-4 text-brand flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-ink/70">After submission, your application will be reviewed by administrators. You'll have access to your pending dashboard immediately, but your membership number will be assigned only after approval.</p>
                </div>
              </div>
            )}

            {/* Nav buttons */}
            <div className="mt-8 flex items-center justify-between">
              <Button variant="outline" onClick={back} disabled={step === 0} leftIcon={<ChevronLeft className="h-4 w-4" />}>
                Back
              </Button>
              {step < STEPS.length - 1 ? (
                <Button onClick={next} rightIcon={<ChevronRight className="h-4 w-4" />}>Continue</Button>
              ) : (
                <Button onClick={submit} disabled={submitting} leftIcon={<Send className="h-4 w-4" />}>
                  {submitting ? "Submitting..." : "Submit Application"}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-ink/50 mt-6">
          By registering, you agree to SNN's membership policies. Your data is stored locally in your browser for this prototype.
        </p>
      </div>
    </div>
  );
}
