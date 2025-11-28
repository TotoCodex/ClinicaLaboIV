import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InhouseAdminComponent } from './inhouse-admin-component';

describe('InhouseAdminComponent', () => {
  let component: InhouseAdminComponent;
  let fixture: ComponentFixture<InhouseAdminComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InhouseAdminComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InhouseAdminComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
