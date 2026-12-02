import java.util.List;

import ch.ivyteam.ivy.process.program.activity.ProgramExecutor;
import ch.ivyteam.ivy.process.program.ui.ProgramEditorUi;
import ch.ivyteam.ivy.process.program.ui.ProgramUiBuilder;
import ch.ivyteam.ivy.process.program.ui.select.SelectItem;

public class TestRuleProgram implements ProgramExecutor, ProgramEditorUi {

  @Override
  public void editor(ProgramUiBuilder ui) {
    ui.group("Decision")
        .add(ui.multiSelect("decision")
            .label("Decision")
            .items(List.of(SelectItem.of("rule#price"), SelectItem.of("rule#tier")))
            .create())
        .create();
    ui.group("Input")
        .add(ui.label("The process data each input reads.").create())
        .add(ui.scriptField("decision[rule#price].input.amount").label("amount").requireType(Number.class).create())
        .add(ui.scriptField("decision[rule#tier].input.customer").label("customer").requireType(String.class).create())
        .create();
  }
}
