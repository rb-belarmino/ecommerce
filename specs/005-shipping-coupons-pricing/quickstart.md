# Quickstart Validation: Frete & Cupons (Spec 005)

1. `npx prisma migrate dev --name add_coupons`
2. `npm run db:seed`
3. `npm run typecheck && npm run lint && npm test`
4. Em `/cart`, informar CEP `01001000`, selecionar uma opção de frete e aplicar `BEMVINDO10` ou `DESCONTO20` verificando o Total Estimado.
