# Legal & Compliance Report: Indian Real Estate Marketplaces 🇮🇳

This report analyzes the legal frameworks (RERA, DPDP Act 2023, IT Act 2000) and Platform Guidelines (Google Play) governing your app, **Ashraye**.

> [!CAUTION]
> **Status: HIGH RISK**. The current codebase is missing mandatory compliance features. Publishing now could lead to app rejection or legal notices.

---

## 1. RERA Compliance (Real Estate Regulation Act)
In India, digital platforms facilitating property sales are widely classified as "Real Estate Agents" (Intermediaries).

### 🚨 Critical Gaps in Ashraye
- **Missing RERA ID Field**: We allow sellers to list properties *without* asking for their RERA Registration Number.
- **Why this is illegal**: Under Section 9 and 10 of RERA, no agent (offline or online) can facilitate a sale of a registered project without quoting its RERA ID. If a user lists a new apartment complex on Ashraye without a RERA ID, **you** (the platform) can be fined.

### ✅ Required Fixes
1.  **Modify Property Form**: Add a mandatory input: *"RERA Registration Number (or 'Individual/Resale' Declaration)"*.
2.  **Display IDs**: Show this ID prominently on the Property Detail screen.
3.  **Disclaimer**: Add a footer on every listing: *"Ashraye is a display platform. Verification of RERA details is the buyer's responsibility."*

---

## 2. DPDP Act 2023 (Data Privacy) & IT Act
The new Digital Personal Data Protection Act is strict about "Consent".

### 🚨 Critical Gaps in Ashraye
- **No Active Consent**: Use of the app is "implied" consent. This is no longer valid.
- **No Privacy Policy Link**: The Login screen has no link to a policy document.
- **No Grievance Officer**: As an "Intermediary" under IT Rules 2021, you *must* publish the name and contact of a Grievance Officer on the app/website.

### ✅ Required Fixes
1.  **Login Screen Update**: Add a checkbox: *"I agree to the Terms of Service & Privacy Policy"*. The "Sign Up" button must be disabled until checked.
2.  **Settings Menu**: Add a "Legal" section listing the Privacy Policy and Grievance Officer contact.
3.  **Data Deletion**: We have a "Delete Account" button (Good!), but we must ensure it **wipes all user data** (chats, listings) from the database to comply with "Right to be Forgotten".

---

## 3. Google Play Store Policy (Real Estate & Financial)
Google is aggressive against apps that "facilitate financial transactions" or "handle sensitive user data".

### 🚨 Critical Gaps in Ashraye
- **Data Safety Form**: You will need to declare exactly what data you collect (Location, Photos, Phone).
- **User Generated Content (UGC)**: Since users can upload photos/text, you **must** have a "Report/Block" feature.
    - *Current State*: We have `Pass` (X) and `Like` (Heart), but no "Report this Listing" button.
    - *Risk*: If someone uploads an illegal image, Google will ban the entire app if users can't report it.

### ✅ Required Fixes
1.  **Add "Report Listing"**: In the Property Detail view, add a "Report" flag icon.
2.  **Add "Block User"**: In chat or profile view.
3.  **EULA**: Show a text saying "Violating content will be removed within 24 hours" (Standard boilerplate required by Apple/Google).

---

## Summary of Action Items

| Priority | Feature | Reason | Effort |
| :--- | :--- | :--- | :--- |
| 🔴 **Critical** | **"I Agree" Checkbox + Links** | DPDP Act / Play Store | Low |
| 🔴 **Critical** | **RERA ID Input Field** | RERA Law (Avoid Fines) | Medium |
| 🔴 **Critical** | **Report/Block Functionality** | Play Store Policy (Anti-Ban) | Medium |
| 🟡 High | **Grievance Officer Info** | IT Act 2021 | Low |
| 🟡 High | **Cascading Data Deletion** | Right to be Forgotten | Backend |

### Recommendation
**Do not publish** until the "Critical" items are resolved. I can implement the **Checkbox** and **RERA Fields** immediately as they are strictly code changes.
