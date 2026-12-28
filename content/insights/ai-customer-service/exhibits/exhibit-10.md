## Support capacity and cost

**Illustrative scenario — not survey data.** DOGITECT created these inputs for the article. They are assumptions for a thought experiment. They describe no employer, customer, vendor price list or observed deployment.

Start with the same monthly intake in each scenario. Round staffing up to whole full-time equivalents (FTEs) separately for each team. Carry unrounded figures through the rest of the calculation. Fractional case counts represent expected volumes.

### Follow each problem for 30 days

Assume a steady flow of **160,000 distinct new problems per month**, with each cohort observed for 30 days after first contact. Use the full workload and expense associated with a mature cohort, even when a return happens in a later calendar month. The 30 days define the observation window. The model does not estimate how changing the window changes the input rates.

Let **C** be claimed automated closures and **F** the subset found to be false. Both volumes are derived from assumed rates. A genuine fix requires evidence that the customer's intended outcome was achieved and remained so over the window. In this simplified illustration every automated claim can be adjudicated independently of a return contact. A real evaluation should report unknown outcomes separately.

- **Autonomous fixes** equal C − F. Of F, 80% return once to a person. The others remain unresolved.
- **Direct human cases** D equal 160,000 − C. They include customers routed to people after an unsuccessful automated attempt that made no closure claim. A fraction of D contacts the centre once more about the same problem.
- **Unique human cases** H equal D + 0.8F. Human support resolves 97.5% of H across all contacts. Total genuine resolutions equal C − F + 0.975H.
- **Front-line contacts** T equal H plus repeat contacts from D. Each contact consumes the stated front-line minutes, including wrap-up. The specialist share of T also consumes the stated specialist minutes. These consultations add labour and do not count as separate customer problems. The model assumes some front-line work even on a referral. For direct transfers straight to a specialist, adjust this allowance.
- **Repeat share** is the sum of returns after false closure and repeats from D, divided by 160,000. These groups are disjoint and each problem can generate at most one return.

### Translate work into capacity and cost

Each FTE contributes 160 paid hours × 60 minutes × 75% available after training, leave and other unavailability × 80% occupied while available, divided by 1.20 to allow for peaks. The result is **4,800 planned handling minutes**. The peak factor adds 20% to average staffing needs before rounding. Divide each skill pool's total minutes by its capacity and round upwards. Add ten knowledge staff and ten supervisors in every scenario.

Monthly labour costs are US$5,000 per front-line FTE, US$8,000 per specialist or knowledge FTE and US$9,000 per supervisor. The common platform costs US$60,000. AI adds US$45,000 for operations and integration. Compute, retrieval and tool costs are blended amounts per original problem across all contacts. Multiply their sum by monthly demand. Allow US$20 of redress for each returning false closure and US$25 of external investigation for every unresolved problem. These expenses are separate from handling time. An unsuccessful recovery may incur both. Divide all costs by distinct genuine resolutions.

### Compare the four scenarios

Use the direct repeat rate to calculate how many of the D cases generate one extra contact. The specialist share applies to all front-line contacts, including repeats. All three AI charges are averages per incoming problem, whether or not it reaches a person.

- **Baseline.** People handle every case. A fifth of customers get back in touch. Allow nine minutes per contact and 30 specialist minutes on 10% of contacts. Charge only the common platform fee for technology.
- **Agent assist.** People still handle every case. The repeat rate falls to 12%. Allow seven minutes per contact and 26 specialist minutes on 10% of contacts. Compute costs US$0.15 and retrieval US$0.05, with no separate tool charge.
- **Controlled autonomy.** The system claims to have closed 60% of cases and 5% of those claims are false. The direct repeat rate is 10%. Allow 11 minutes per contact and 30 specialist minutes on 20% of contacts. Compute, retrieval and tools cost US$0.40, US$0.10 and US$0.10 respectively.
- **Stress.** The system claims to have closed 70% of cases and 25% of those claims are false. The direct repeat rate is 25%. Allow 15 minutes per contact and 40 specialist minutes on 25% of contacts. Compute, retrieval and tools cost US$2, US$0.25 and US$0.25 respectively.

In controlled autonomy, 96,000 claims include 4,800 false closures. Of these, 3,840 return. The 64,000 direct human cases produce 6,400 repeat contacts. The resulting 74,240 front-line contacts and 14,848 specialist consultations require 171 and 93 FTEs respectively. With the two fixed teams, 284 FTEs cost US$1,769,000. Add US$105,000 in platforms and operations, US$96,000 for variable AI use, US$76,800 redress and US$66,400 investigation. The result is **US$2,113,200 for 157,344 resolutions**, or **US$13.43 each**.

### Read the limits of the calculation

The reverse test starts with a target of 100 FTEs. With 20 fixed roles, only 80 of the original 480 operating FTEs remain. If residual handling times, repeat propensity, specialist mix and productivity stay unchanged, removing five sixths of operating demand leaves 60 front-line and 20 specialist FTEs. This assumes five sixths of all issues are resolved autonomously without a single false closure. The resulting costs are mechanical consequences of deliberately idealised assumptions.

The full scenarios vary several inputs together. The sensitivity tests change one assumption at a time. In practice several may move together. Human success is deliberately held constant despite changing difficulty. The model excludes queue dynamics, multiple returns, shift minima, language cover, transition expense, idle capacity during reassignment, long-term customer loss and severe incidents. A planning estimate cannot establish response-time guarantees, actual cash savings or profit. Validate the mix, arrival peaks and staffing floors against local evidence before setting a roster.

### What if the rota does not change?

When 40% of customers return after a false closure instead of 80%, five fewer front-line FTEs and two fewer specialists lower planned labour cost. To value the same workload with the controlled rota retained, add US$41,000 to US$2,080,600. Divide by 155,472 verified outcomes for US$13.65 per fix. The 1,872 lost resolutions equal 4,800 false claims × (0.80 − 0.40) × 0.975. The separate hourly illustration uses 3,600 seconds divided by 50 enquiries, then deducts 100 reviews at 12 seconds before dividing the remaining 2,400 seconds by 72 and rounding down to whole enquiries.
