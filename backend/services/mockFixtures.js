module.exports = {
  company: {
    name: {
      value: "VeloTech",
      source: "extractive",
      evidence: "VeloTech is the pioneer in automated workflow intelligence",
      confidence: 98
    },
    industry: {
      value: "FinTech / Enterprise SaaS",
      source: "generated",
      evidence: "generated",
      confidence: 90
    },
    description: {
      value: "VeloTech provides real-time transaction reconciliation and automated ledger management for digital banking products.",
      source: "extractive",
      evidence: "We provide real-time transaction reconciliation and automated ledger management",
      confidence: 95
    },
    valueProposition: {
      value: "Eliminate manual financial reconciliation errors and reduce monthly close cycle times by 80% through automated double-entry ledger validation.",
      source: "generated",
      evidence: "generated",
      confidence: 92
    },
    targetMarketSummary: {
      value: "Finance operations, accounting teams, and compliance officers at mid-market digital finance, banking, and ecommerce platforms.",
      source: "generated",
      evidence: "generated",
      confidence: 88
    }
  },

  products: {
    products: [
      {
        name: {
          value: "VeloReconcile",
          source: "extractive",
          evidence: "VeloReconcile automates transaction matching",
          confidence: 99
        },
        description: {
          value: "An automated transaction matching engine that pairs deposits, withdrawals, and gateways in real-time.",
          source: "generated",
          evidence: "generated",
          confidence: 95
        },
        keyFeatures: {
          value: ["Multi-gateway support (Stripe, Adyen, PayPal)", "Automated anomaly flagging", "Instant ledger syncing"],
          source: "generated",
          evidence: "generated",
          confidence: 90
        },
        targetUseCase: {
          value: "Reconciling daily credit card settlements against bank statement ledgers automatically.",
          source: "generated",
          evidence: "generated",
          confidence: 92
        },
        idealCustomerSummary: {
          value: "High-growth ecommerce merchants and digital wallets processing over 50,000 transactions monthly.",
          source: "generated",
          evidence: "generated",
          confidence: 94
        }
      },
      {
        name: {
          value: "VeloLedger",
          source: "extractive",
          evidence: "VeloLedger provides audit-ready journals",
          confidence: 97
        },
        description: {
          value: "A high-performance immutable ledger database that complies with GAAP and IFRS standards.",
          source: "generated",
          evidence: "generated",
          confidence: 93
        },
        keyFeatures: {
          value: ["Double-entry verification", "Immutable transaction logging", "Automated export to NetSuite and ERPs"],
          source: "generated",
          evidence: "generated",
          confidence: 89
        },
        targetUseCase: {
          value: "Maintaining a secure, append-only secondary ledger for financial auditing and reporting.",
          source: "generated",
          evidence: "generated",
          confidence: 91
        },
        idealCustomerSummary: {
          value: "Series A to C fintech companies preparing for financial audits.",
          source: "generated",
          evidence: "generated",
          confidence: 90
        }
      },
      {
        name: {
          value: "VeloCompliance",
          source: "generated",
          evidence: "generated",
          confidence: 85
        },
        description: {
          value: "A regulatory compliance reporting tool that automatically generates SAR and AML files based on ledger histories.",
          source: "generated",
          evidence: "generated",
          confidence: 90
        },
        keyFeatures: {
          value: ["Real-time transaction monitoring", "Automated SAR form filing draft", "PEP and sanction list checks"],
          source: "generated",
          evidence: "generated",
          confidence: 87
        },
        targetUseCase: {
          value: "Running automated suspicious activity detection across all accounts on a daily basis.",
          source: "generated",
          evidence: "generated",
          confidence: 88
        },
        idealCustomerSummary: {
          value: "Digital banks and lending institutions subject to strict anti-money laundering regulations.",
          source: "generated",
          evidence: "generated",
          confidence: 92
        }
      }
    ]
  },

  icps: {
    icps: [
      {
        name: {
          value: "Mid-Market Digital Wallets",
          source: "generated",
          evidence: "generated",
          confidence: 90
        },
        industry: {
          value: "Financial Services / Digital Banking",
          source: "generated",
          evidence: "generated",
          confidence: 92
        },
        companySizeRange: {
          value: "100 - 500 employees",
          source: "generated",
          evidence: "generated",
          confidence: 94
        },
        keyPainPoints: {
          value: ["Manual transaction matching takes too many hours", "High transaction volume causes database bottlenecks", "Inability to reconcile cross-border payments quickly"],
          source: "generated",
          evidence: "generated",
          confidence: 93
        },
        buyingTriggers: {
          value: ["Hiring additional finance analysts just to do data entry", "Expanding services to a new country with local currency", "Experiencing a audit discrepancy notification"],
          source: "generated",
          evidence: "generated",
          confidence: 89
        }
      },
      {
        name: {
          value: "High-Volume Neo-Banks",
          source: "generated",
          evidence: "generated",
          confidence: 88
        },
        industry: {
          value: "Consumer Fintech",
          source: "generated",
          evidence: "generated",
          confidence: 95
        },
        companySizeRange: {
          value: "500 - 2,500 employees",
          source: "generated",
          evidence: "generated",
          confidence: 90
        },
        keyPainPoints: {
          value: ["High cost of chargeback reconciliation", "Lack of audit trails for secondary ledgers", "Real-time compliance monitoring latency"],
          source: "generated",
          evidence: "generated",
          confidence: 91
        },
        buyingTriggers: {
          value: ["Preparing for SOC 2 Type II or financial audits", "Raising a Series B or C round and upgrading ERP systems", "Receiving compliance warnings from banking partners"],
          source: "generated",
          evidence: "generated",
          confidence: 92
        }
      },
      {
        name: {
          value: "SaaS Platforms with Embedded Finance",
          source: "generated",
          evidence: "generated",
          confidence: 87
        },
        industry: {
          value: "Enterprise software / Ecommerce enablement",
          source: "generated",
          evidence: "generated",
          confidence: 90
        },
        companySizeRange: {
          value: "200 - 1,000 employees",
          source: "generated",
          evidence: "generated",
          confidence: 89
        },
        keyPainPoints: {
          value: ["Complexity of payout schedules to sub-merchants", "High developer overhead maintaining internal ledgers", "Unmapped transaction failures causing support tickets"],
          source: "generated",
          evidence: "generated",
          confidence: 92
        },
        buyingTriggers: {
          value: ["Launch of new payout features for merchants", "Migration of backend to a third-party ledger system", "Hiring of first dedicated FinOps controller"],
          source: "generated",
          evidence: "generated",
          confidence: 90
        }
      }
    ]
  },

  personas: {
    personas: [
      {
        name: {
          value: "VP of Finance Operations",
          source: "generated",
          evidence: "generated",
          confidence: 95
        },
        seniorityLevel: {
          value: "VP / Executive",
          source: "generated",
          evidence: "generated",
          confidence: 97
        },
        responsibilities: {
          value: ["Overseeing transaction reconciliation team", "Evaluating financial software tooling", "Reporting close cycles and errors to the CFO"],
          source: "generated",
          evidence: "generated",
          confidence: 96
        },
        goals: {
          value: ["Reduce daily reconciliation times by 90%", "Minimize end-of-month reporting delays", "Scale the transaction volume without doubling headcount"],
          source: "generated",
          evidence: "generated",
          confidence: 94
        },
        objections: {
          value: ["High initial integration engineering effort needed", "Concern over data security and SOC compliance", "Disrupting existing spreadsheet workflows"],
          source: "generated",
          evidence: "generated",
          confidence: 91
        },
        preferredChannel: {
          value: {
            channel: "LinkedIn",
            reason: "LinkedIn is best because VPs of FinOps regularly network there to see what other high-growth finance teams use."
          },
          source: "generated",
          evidence: "generated",
          confidence: 88
        }
      },
      {
        name: {
          value: "Finance Automation Lead",
          source: "generated",
          evidence: "generated",
          confidence: 90
        },
        seniorityLevel: {
          value: "Director / Manager",
          source: "generated",
          evidence: "generated",
          confidence: 92
        },
        responsibilities: {
          value: ["Implementing financial tech stack integrations", "Writing SQL scripts to match unaligned records", "Troubleshooting bank statement import errors"],
          source: "generated",
          evidence: "generated",
          confidence: 93
        },
        goals: {
          value: ["Automate manual database checks", "Unify transaction records from Stripe and Adyen", "Maintain zero-error balances on secondary ledgers"],
          source: "generated",
          evidence: "generated",
          confidence: 91
        },
        objections: {
          value: ["API limitations of the software with custom ledger fields", "Does the system handle edge cases like partial refunds?", "Pricing might exceed the cost of manual headcount"],
          source: "generated",
          evidence: "generated",
          confidence: 87
        },
        preferredChannel: {
          value: {
            channel: "email",
            reason: "Email works best for tech leads because they prefer a structured message containing API examples and product diagrams."
          },
          source: "generated",
          evidence: "generated",
          confidence: 85
        }
      },
      {
        name: {
          value: "Risk & Compliance Officer",
          source: "generated",
          evidence: "generated",
          confidence: 92
        },
        seniorityLevel: {
          value: "C-Suite / Executive",
          source: "generated",
          evidence: "generated",
          confidence: 95
        },
        responsibilities: {
          value: ["Preventing AML failures", "Signing off on SEC and GAAP audit reports", "Handling audit requests from federal regulators"],
          source: "generated",
          evidence: "generated",
          confidence: 94
        },
        goals: {
          value: ["Ensure 100% auditability for every single ledger entry", "Draft and submit compliance reports on time", "Avoid any regulatory fines"],
          source: "generated",
          evidence: "generated",
          confidence: 96
        },
        objections: {
          value: ["Does the software support custom AML workflows?", "Concern about audit log immutability", "Vendor risk assessment takes too long"],
          source: "generated",
          evidence: "generated",
          confidence: 89
        },
        preferredChannel: {
          value: {
            channel: "phone",
            reason: "Phone is preferred because compliance officers value direct strategic consultations to discuss regulatory issues immediately."
          },
          source: "generated",
          evidence: "generated",
          confidence: 82
        }
      }
    ]
  }
};
