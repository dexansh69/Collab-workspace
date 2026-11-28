![alt text](image.png)
Schema learning :-
pnpm --filter @collab/db exec prisma validate

Part | Meaning
pnpm|Package manager, jo commands run karta hai
--filter @collab/db	Sirf @collab/db workspace package ko target karo
exec	Us package ke context mein command execute karo
prisma validate	Prisma schema ki syntax aur relations validate karo

how to catch unknown errors ye seekha 