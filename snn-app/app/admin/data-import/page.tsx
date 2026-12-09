"use client";

import React, { useState } from "react";
import { Upload, FileSpreadsheet, Wand2, CheckCircle2, AlertCircle, ArrowRight } from "lucide-react";
import { AdminPage } from "@/components/admin/AdminPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Table, TableRow, TableCell } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";
import { generateId } from "@/lib/utils";

const DEMO_IMPORT_DATA = [
  { membershipNumber: 101, fullName: "Asha Mwita", email: "asha.mwita@example.com", phone: "+1 202-555-5001", state: "Maryland", city: "Baltimore" },
  { membershipNumber: 102, fullName: "Joseph Komba", email: "joseph.komba@example.com", phone: "+1 202-555-5002", state: "Virginia", city: "Arlington" },
  { membershipNumber: 103, fullName: "Neema Sumari", email: "neema.sumari@example.com", phone: "+1 202-555-5003", state: "District of Columbia", city: "Washington" },
  { membershipNumber: 104, fullName: "Baraka Mushi", email: "baraka.mushi@example.com", phone: "+1 202-555-5004", state: "Maryland", city: "Silver Spring" },
  { membershipNumber: 105, fullName: "Tatu Hassan", email: "tatu.hassan@example.com", phone: "+1 202-555-5005", state: "Virginia", city: "Alexandria" },
];

export default function DataImportPage() {
  const toast = useToast();
  const [stage, setStage] = useState<"upload" | "preview" | "mapping" | "validation" | "summary">("upload");
  const [data, setData] = useState<any[]>([]);

  const loadDemo = () => {
    setData(DEMO_IMPORT_DATA);
    setStage("preview");
    toast.success("Demo data loaded", `${DEMO_IMPORT_DATA.length} records ready for import.`);
  };

  const downloadTemplate = () => {
    const headers = ["membership_number", "full_name", "email", "phone", "state", "city"];
    const csv = headers.join(",") + "\n" + DEMO_IMPORT_DATA.slice(0, 2).map((d) => `${d.membershipNumber},${d.fullName},${d.email},${d.phone},${d.state},${d.city}`).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "snn-import-template.csv"; a.click();
    URL.revokeObjectURL(url);
    toast.success("Template downloaded");
  };

  const proceed = () => {
    if (stage === "preview") setStage("mapping");
    else if (stage === "mapping") setStage("validation");
    else if (stage === "validation") setStage("summary");
    else if (stage === "summary") {
      toast.success("Import complete", `${data.length} records imported successfully.`);
      setStage("upload"); setData([]);
    }
  };

  return (
    <AdminPage title="Data Import" description="Import existing membership records from Excel/CSV" actions={<ButtonLink href="/admin/data-import/history" variant="outline" size="sm">Import History</ButtonLink>}>
      {/* Stepper */}
      <div className="mb-6 flex items-center justify-between">
        {["Upload", "Preview", "Mapping", "Validation", "Summary"].map((s, i) => {
          const idx = ["upload", "preview", "mapping", "validation", "summary"].indexOf(stage);
          return (
            <React.Fragment key={s}>
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${i <= idx ? "bg-brand text-white" : "bg-sage text-ink/50"}`}>{i < idx ? <CheckCircle2 className="h-4 w-4" /> : i + 1}</div>
                <p className={`text-[10px] mt-1 ${i === idx ? "text-brand font-medium" : "text-ink/50"}`}>{s}</p>
              </div>
              {i < 4 && <div className={`flex-1 h-0.5 mx-1 ${i < idx ? "bg-brand" : "bg-sage"}`} />}
            </React.Fragment>
          );
        })}
      </div>

      <Card>
        <CardContent className="p-6">
          {stage === "upload" && (
            <div className="text-center">
              <FileSpreadsheet className="h-12 w-12 text-brand/40 mx-auto mb-3" />
              <h3 className="font-semibold text-brand">Upload Excel or CSV File</h3>
              <p className="text-sm text-ink/60 mt-1 mb-4">Upload an Excel or CSV file containing existing membership records.</p>
              <div className="border-2 border-dashed border-sage rounded-lg p-8 mb-4">
                <Upload className="h-8 w-8 text-brand/40 mx-auto mb-2" />
                <p className="text-sm text-ink/60">Click to upload or drag and drop</p>
                <p className="text-xs text-ink/40 mt-1">.xlsx, .xls, or .csv files</p>
              </div>
              <div className="flex flex-wrap gap-3 justify-center">
                <Button onClick={loadDemo} leftIcon={<Wand2 className="h-4 w-4" />}>Load Demo Excel Data</Button>
                <Button variant="outline" onClick={downloadTemplate}>Download Sample Template</Button>
              </div>
              <p className="text-xs text-ink/50 mt-4 max-w-md mx-auto">This is a simulated import workflow. No real file is processed. Use "Load Demo Excel Data" to see the full workflow.</p>
            </div>
          )}

          {stage === "preview" && (
            <div>
              <h3 className="font-semibold text-brand mb-3">File Preview</h3>
              <p className="text-sm text-ink/60 mb-4">Review the data before proceeding to column mapping.</p>
              <Table headers={["Membership #", "Full Name", "Email", "Phone", "State", "City"]}>
                {data.map((d, i) => (
                  <TableRow key={i}>
                    <TableCell>#{d.membershipNumber}</TableCell>
                    <TableCell className="text-sm font-medium">{d.fullName}</TableCell>
                    <TableCell className="text-xs">{d.email}</TableCell>
                    <TableCell className="text-xs">{d.phone}</TableCell>
                    <TableCell className="text-xs">{d.state}</TableCell>
                    <TableCell className="text-xs">{d.city}</TableCell>
                  </TableRow>
                ))}
              </Table>
              <div className="flex justify-end mt-4">
                <Button onClick={proceed} rightIcon={<ArrowRight className="h-4 w-4" />}>Continue to Mapping</Button>
              </div>
            </div>
          )}

          {stage === "mapping" && (
            <div>
              <h3 className="font-semibold text-brand mb-3">Column Mapping</h3>
              <p className="text-sm text-ink/60 mb-4">Map your file's columns to SNN fields.</p>
              <div className="space-y-3">
                {["Membership Number", "Full Name", "Email", "Phone", "State", "City"].map((field) => (
                  <div key={field} className="flex items-center gap-3 p-3 bg-sage/40 rounded-md">
                    <span className="text-sm font-medium text-brand w-40">{field}</span>
                    <ArrowRight className="h-4 w-4 text-ink/40" />
                    <select className="flex-1 rounded-md border border-sage bg-white px-3 py-2 text-sm" defaultValue={field.toLowerCase().replace(" ", "_")}>
                      <option value="">— Not mapped —</option>
                      {["membership_number", "full_name", "email", "phone", "state", "city"].map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                ))}
              </div>
              <div className="flex justify-end mt-4">
                <Button onClick={proceed} rightIcon={<ArrowRight className="h-4 w-4" />}>Continue to Validation</Button>
              </div>
            </div>
          )}

          {stage === "validation" && (
            <div>
              <h3 className="font-semibold text-brand mb-3">Validation Results</h3>
              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 p-3 bg-success-soft rounded-md"><CheckCircle2 className="h-4 w-4 text-success" /><p className="text-sm text-success">All {data.length} records passed validation</p></div>
                <div className="flex items-center gap-2 p-3 bg-success-soft rounded-md"><CheckCircle2 className="h-4 w-4 text-success" /><p className="text-sm text-success">No duplicates detected</p></div>
                <div className="flex items-center gap-2 p-3 bg-success-soft rounded-md"><CheckCircle2 className="h-4 w-4 text-success" /><p className="text-sm text-success">All required fields present</p></div>
                <div className="flex items-center gap-2 p-3 bg-info-soft rounded-md"><CheckCircle2 className="h-4 w-4 text-info" /><p className="text-sm text-info">Existing membership numbers will be preserved</p></div>
              </div>
              <div className="flex justify-end">
                <Button onClick={proceed} rightIcon={<ArrowRight className="h-4 w-4" />}>Continue to Summary</Button>
              </div>
            </div>
          )}

          {stage === "summary" && (
            <div className="text-center">
              <CheckCircle2 className="h-12 w-12 text-success mx-auto mb-3" />
              <h3 className="font-semibold text-brand">Ready to Import</h3>
              <p className="text-sm text-ink/60 mt-1 mb-4">{data.length} records will be imported with preserved membership numbers.</p>
              <div className="bg-sage/40 rounded-md p-4 mb-4 max-w-md mx-auto text-left text-sm space-y-2">
                <div className="flex justify-between"><span className="text-ink/60">Total Records</span><span className="font-medium">{data.length}</span></div>
                <div className="flex justify-between"><span className="text-ink/60">Valid Records</span><span className="font-medium text-success">{data.length}</span></div>
                <div className="flex justify-between"><span className="text-ink/60">Duplicates</span><span className="font-medium">0</span></div>
                <div className="flex justify-between"><span className="text-ink/60">Errors</span><span className="font-medium">0</span></div>
              </div>
              <div className="bg-info-soft border border-info/20 rounded-md p-3 mb-4 max-w-md mx-auto">
                <p className="text-xs text-info">After import, simulated account activation links will be generated for each member to set their passwords.</p>
              </div>
              <Button onClick={proceed}>Confirm Import</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </AdminPage>
  );
}
